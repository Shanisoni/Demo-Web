const express = require('express');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const compression = require('compression');
const helmet = require('helmet');
const logger = require('../utils/logger');

// Enterprise-grade rate limiting
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: message,
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health';
    }
  });
};

// API rate limiting (100 requests per 15 minutes)
const apiLimiter = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests
  'Too many API requests from this IP, please try again later.'
);

// Auth rate limiting (5 attempts per 15 minutes)
const authLimiter = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many authentication attempts, please try again later.'
);

// Search rate limiting (20 searches per 5 minutes)
const searchLimiter = createRateLimit(
  5 * 60 * 1000, // 5 minutes
  20, // 20 searches
  'Too many search requests, please slow down.'
);

// Slow down responses after 50 requests per 15 minutes
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Allow 50 requests per 15 minutes, then...
  delayMs: () => 500, // Add 500ms delay per request after delayAfter
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  skip: (req) => req.path === '/health'
});

// Enterprise security headers
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://ui-avatars.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.stripe.com"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});

// Request ID middleware for tracing
const requestId = (req, res, next) => {
  req.requestId = req.headers['x-request-id'] || 
    req.headers['x-correlation-id'] || 
    `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  res.set('X-Request-ID', req.requestId);
  res.set('X-Correlation-ID', req.requestId);
  next();
};

// Enterprise logging middleware
const enterpriseLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log request start
  logger.info('Request started', {
    type: 'http_request_start',
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    userAgent: req.get('User-Agent'),
    ip: req.ip || req.connection.remoteAddress,
    referer: req.get('Referer'),
    userId: req.user?.id,
    sessionId: req.sessionID,
    timestamp: new Date().toISOString()
  });

  // Log response
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    logger.info('Request completed', {
      type: 'http_request_complete',
      requestId: req.requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: duration,
      contentLength: res.get('Content-Length'),
      userId: req.user?.id,
      sessionId: req.sessionID,
      timestamp: new Date().toISOString()
    });

    // Log performance metrics
    if (duration > 1000) {
      logger.warn('Slow request detected', {
        type: 'performance_warning',
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl,
        duration: duration,
        threshold: 1000
      });
    }
  });

  next();
};

// Business metrics middleware
const businessMetrics = (req, res, next) => {
  // Track API usage
  if (req.path.startsWith('/api/')) {
    logger.info('API usage', {
      type: 'api_usage',
      endpoint: req.path,
      method: req.method,
      userId: req.user?.id,
      timestamp: new Date().toISOString()
    });
  }

  // Track page views
  if (!req.path.startsWith('/api/') && req.method === 'GET') {
    logger.info('Page view', {
      type: 'page_view',
      path: req.path,
      userAgent: req.get('User-Agent'),
      referer: req.get('Referer'),
      userId: req.user?.id,
      timestamp: new Date().toISOString()
    });
  }

  next();
};

// Error tracking middleware
const errorTracker = (err, req, res, next) => {
  // Log error with context
  logger.error('Application error', {
    type: 'application_error',
    error: {
      name: err.name,
      message: err.message,
      stack: err.stack
    },
    request: {
      method: req.method,
      url: req.originalUrl,
      headers: req.headers,
      body: req.body,
      query: req.query,
      params: req.params
    },
    requestId: req.requestId,
    userId: req.user?.id,
    sessionId: req.sessionID,
    timestamp: new Date().toISOString()
  });

  // Send error response
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal Server Error' 
    : err.message;

  res.status(statusCode).json({
    error: {
      message,
      code: err.code || 'INTERNAL_ERROR',
      requestId: req.requestId,
      timestamp: new Date().toISOString()
    }
  });
};

// Health check with detailed metrics
const healthCheck = (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
    memory: process.memoryUsage(),
    pid: process.pid,
    platform: process.platform,
    nodeVersion: process.version,
    requestId: req.requestId
  };

  // Log health check
  logger.info('Health check', {
    type: 'health_check',
    ...health
  });

  res.json(health);
};

module.exports = {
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
};
