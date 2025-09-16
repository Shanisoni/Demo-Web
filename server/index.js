const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

// Import custom modules
const logger = require('./utils/logger');
const vercelLogger = require('./utils/vercelLogger');
const logForwarder = require('./utils/logForwarder');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const {
  apiLimiter,
  authLimiter,
  searchLimiter,
  speedLimiter,
  securityHeaders,
  requestId,
  enterpriseLogger,
  businessMetrics,
  errorTracker,
  healthCheck
} = require('./middleware/enterprise');

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const blogRoutes = require('./routes/blog');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const analyticsRoutes = require('./routes/analytics');
const searchRoutes = require('./routes/search');

// Import database initialization
const { initializeDatabase } = require('./database/init');

const app = express();
const PORT = process.env.PORT || 5000;

// Enterprise middleware stack
app.use(requestId);
app.use(securityHeaders);
app.use(enterpriseLogger);
app.use(businessMetrics);

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? [process.env.FRONTEND_URL || 'https://demo-web-app.vercel.app'] 
    : ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Correlation-ID']
}));

// Compression
app.use(compression());

// Speed limiting
app.use(speedLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'demo-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Morgan HTTP logging (only in development)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('combined', {
    stream: {
      write: (message) => {
        vercelLogger.info(message.trim());
      }
    }
  }));
}

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint with enterprise metrics
app.get('/health', healthCheck);

// API routes with enterprise rate limiting
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', apiLimiter, searchLimiter, productRoutes);
app.use('/api/blog', apiLimiter, blogRoutes);
app.use('/api/cart', apiLimiter, cartRoutes);
app.use('/api/orders', apiLimiter, orderRoutes);
app.use('/api/users', apiLimiter, userRoutes);
app.use('/api/analytics', apiLimiter, analyticsRoutes);
app.use('/api/search', apiLimiter, searchLimiter, searchRoutes);

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use(errorTracker);

// Initialize database and start server
async function startServer() {
  try {
    await initializeDatabase();
    logger.info('Database initialized successfully');
    
    // Start log forwarder
    if (process.env.LOG_FORWARDING_ENABLED === 'true') {
      logForwarder.start();
      logger.info('Log forwarder started');
    }
    
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
      console.log(`🚀 Demo Web App running on http://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  logForwarder.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  logForwarder.stop();
  process.exit(0);
});

startServer();
