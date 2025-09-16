const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { loadDatabase, saveDatabase } = require('../database/init');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Validation middleware
const validateRegister = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').trim().isLength({ min: 1 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1 }).withMessage('Last name is required')
];

const validateLogin = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
];

// Register new user
router.post('/register', validateRegister, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password, firstName, lastName } = req.body;
    const database = loadDatabase();

    // Check if user already exists
    const existingUser = database.users.find(user => user.email === email);
    if (existingUser) {
      logger.logBusinessEvent('user_registration_failed', {
        reason: 'email_already_exists',
        email: email,
        requestId: req.requestId
      });
      
      return res.status(409).json({
        error: 'User already exists with this email'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create new user
    const newUser = {
      id: `user_${uuidv4()}`,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      avatar: `https://ui-avatars.com/api/?name=${firstName}+${lastName}&background=random`,
      phone: null,
      address: null,
      preferences: {
        newsletter: false,
        notifications: true,
        theme: 'light'
      },
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
      isActive: true
    };

    database.users.push(newUser);
    saveDatabase(database);

    // Generate JWT token
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email },
      process.env.JWT_SECRET || 'demo-secret',
      { expiresIn: '24h' }
    );

    // Log successful registration
    logger.logBusinessEvent('user_registered', {
      userId: newUser.id,
      email: newUser.email,
      requestId: req.requestId
    });

    // Remove password from response
    const { password: _, ...userResponse } = newUser;

    res.status(201).json({
      message: 'User registered successfully',
      user: userResponse,
      token
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Login user
router.post('/login', validateLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;
    const database = loadDatabase();

    // Find user
    const user = database.users.find(user => user.email === email);
    if (!user) {
      logger.logSecurityEvent('login_failed', {
        reason: 'user_not_found',
        email: email,
        requestId: req.requestId,
        ip: req.ip
      });
      
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      logger.logSecurityEvent('login_failed', {
        reason: 'account_inactive',
        userId: user.id,
        email: email,
        requestId: req.requestId,
        ip: req.ip
      });
      
      return res.status(401).json({
        error: 'Account is inactive'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      logger.logSecurityEvent('login_failed', {
        reason: 'invalid_password',
        userId: user.id,
        email: email,
        requestId: req.requestId,
        ip: req.ip
      });
      
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Update last login
    user.lastLoginAt = new Date().toISOString();
    saveDatabase(database);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'demo-secret',
      { expiresIn: '24h' }
    );

    // Set session
    req.session.userId = user.id;
    req.session.userEmail = user.email;

    // Log successful login
    logger.logBusinessEvent('user_logged_in', {
      userId: user.id,
      email: user.email,
      requestId: req.requestId,
      ip: req.ip
    });

    // Remove password from response
    const { password: _, ...userResponse } = user;

    res.json({
      message: 'Login successful',
      user: userResponse,
      token
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Logout user
router.post('/logout', (req, res) => {
  try {
    const userId = req.session.userId;
    
    // Destroy session
    req.session.destroy((err) => {
      if (err) {
        logger.logError(err, req);
        return res.status(500).json({
          error: 'Failed to logout'
        });
      }

      // Log logout
      if (userId) {
        logger.logBusinessEvent('user_logged_out', {
          userId: userId,
          requestId: req.requestId
        });
      }

      res.json({
        message: 'Logout successful'
      });
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get current user
router.get('/me', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Not authenticated'
      });
    }

    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password: _, ...userResponse } = user;

    res.json({
      user: userResponse
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Refresh token
router.post('/refresh', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Not authenticated'
      });
    }

    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'User not found or inactive'
      });
    }

    // Generate new JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'demo-secret',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Token refreshed successfully',
      token
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
