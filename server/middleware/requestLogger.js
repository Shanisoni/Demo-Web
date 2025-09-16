const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// Request ID middleware
const requestId = (req, res, next) => {
  req.requestId = req.headers['x-request-id'] || uuidv4();
  res.set('X-Request-ID', req.requestId);
  next();
};

// Request timing middleware
const requestTiming = (req, res, next) => {
  req.startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - req.startTime;
    req.responseTime = responseTime;
    
    // Log the request
    logger.logRequest(req, res, responseTime);
    
    // Add response time header
    res.set('X-Response-Time', `${responseTime}ms`);
  });
  
  next();
};

// Enhanced request logging middleware
const requestLogger = (req, res, next) => {
  // Add request ID
  requestId(req, res, () => {
    // Add timing
    requestTiming(req, res, () => {
      // Log additional request details
      const requestData = {
        type: 'request_start',
        method: req.method,
        url: req.originalUrl,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        referer: req.get('Referer'),
        contentType: req.get('Content-Type'),
        contentLength: req.get('Content-Length'),
        accept: req.get('Accept'),
        acceptLanguage: req.get('Accept-Language'),
        acceptEncoding: req.get('Accept-Encoding'),
        connection: req.get('Connection'),
        host: req.get('Host'),
        requestId: req.requestId,
        sessionId: req.sessionID,
        userId: req.user?.id,
        timestamp: new Date().toISOString()
      };

      logger.info('Request Started', requestData);
      next();
    });
  });
};

// Error logging middleware
const errorLogger = (err, req, res, next) => {
  logger.logError(err, req, {
    type: 'middleware_error',
    middleware: 'requestLogger'
  });
  next(err);
};

module.exports = {
  requestLogger,
  requestId,
  requestTiming,
  errorLogger
};
