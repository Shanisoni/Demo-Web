const express = require('express');
const { loadDatabase, saveDatabase } = require('../database/init');
const logger = require('../utils/logger');

const router = express.Router();

// Get user profile
router.get('/profile', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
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
    const { password: _, ...userProfile } = user;

    res.json({
      user: userProfile
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Update user profile
router.put('/profile', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { firstName, lastName, phone, address, preferences } = req.body;
    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Update user fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (address) user.address = address;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    user.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log profile update
    logger.logBusinessEvent('user_profile_updated', {
      userId: userId,
      updatedFields: Object.keys(req.body),
      requestId: req.requestId
    });

    // Remove password from response
    const { password: _, ...userProfile } = user;

    res.json({
      message: 'Profile updated successfully',
      user: userProfile
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get user's order history
router.get('/orders', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    const database = loadDatabase();
    
    let orders = database.orders.filter(order => order.customerId === userId);
    
    // Filter by status if provided
    if (status) {
      orders = orders.filter(order => order.status === status);
    }

    // Sort by creation date (newest first)
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedOrders = orders.slice(startIndex, endIndex);

    res.json({
      orders: paginatedOrders,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(orders.length / parseInt(limit)),
        totalOrders: orders.length
      }
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get user's wishlist
router.get('/wishlist', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const database = loadDatabase();
    const user = database.users.find(user => user.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Get or create wishlist
    let wishlist = database.wishlists?.find(wishlist => wishlist.userId === userId);
    if (!wishlist) {
      wishlist = {
        id: `wishlist_${userId}`,
        userId: userId,
        items: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (!database.wishlists) database.wishlists = [];
      database.wishlists.push(wishlist);
      saveDatabase(database);
    }

    res.json({
      wishlist: wishlist
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Add item to wishlist
router.post('/wishlist/items', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { productId } = req.body;
    
    if (!productId) {
      return res.status(400).json({
        error: 'Product ID is required'
      });
    }

    const database = loadDatabase();
    const product = database.products.find(p => p.id === productId);
    
    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    // Get or create wishlist
    let wishlist = database.wishlists?.find(wishlist => wishlist.userId === userId);
    if (!wishlist) {
      wishlist = {
        id: `wishlist_${userId}`,
        userId: userId,
        items: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (!database.wishlists) database.wishlists = [];
      database.wishlists.push(wishlist);
    }

    // Check if item already exists in wishlist
    const existingItem = wishlist.items.find(item => item.productId === productId);
    
    if (existingItem) {
      return res.status(400).json({
        error: 'Item already in wishlist'
      });
    }

    // Add item to wishlist
    wishlist.items.push({
      productId: productId,
      name: product.name,
      price: product.price,
      thumbnail: product.thumbnail,
      addedAt: new Date().toISOString()
    });

    wishlist.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log wishlist addition
    logger.logBusinessEvent('item_added_to_wishlist', {
      userId: userId,
      productId: productId,
      productName: product.name,
      requestId: req.requestId
    });

    res.json({
      message: 'Item added to wishlist successfully',
      wishlist: wishlist
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Remove item from wishlist
router.delete('/wishlist/items/:productId', (req, res) => {
  try {
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    const { productId } = req.params;
    const database = loadDatabase();
    const wishlist = database.wishlists?.find(wishlist => wishlist.userId === userId);
    
    if (!wishlist) {
      return res.status(404).json({
        error: 'Wishlist not found'
      });
    }

    const itemIndex = wishlist.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
      return res.status(404).json({
        error: 'Item not found in wishlist'
      });
    }

    const removedItem = wishlist.items[itemIndex];
    wishlist.items.splice(itemIndex, 1);
    wishlist.updatedAt = new Date().toISOString();
    saveDatabase(database);

    // Log wishlist removal
    logger.logBusinessEvent('item_removed_from_wishlist', {
      userId: userId,
      productId: productId,
      productName: removedItem.name,
      requestId: req.requestId
    });

    res.json({
      message: 'Item removed from wishlist successfully',
      wishlist: wishlist
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
