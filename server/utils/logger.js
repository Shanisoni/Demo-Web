const winston = require('winston');
const path = require('path');
const DailyRotateFile = require('winston-daily-rotate-file');

// Create logs directory if it doesn't exist
const fs = require('fs');
const logDir = process.env.LOG_FILE_PATH || './logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Custom format for structured logging
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss.SSS'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const logEntry = {
      timestamp,
      level,
      message,
      service: 'demo-web-app',
      environment: process.env.NODE_ENV || 'development',
      ...meta
    };
    return JSON.stringify(logEntry);
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: {
    service: 'demo-web-app',
    version: process.env.npm_package_version || '1.0.0'
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    
    // Daily rotate file for all logs
    new DailyRotateFile({
      filename: path.join(logDir, 'application-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: process.env.LOG_MAX_SIZE || '20m',
      maxFiles: process.env.LOG_MAX_FILES || '30d',
      zippedArchive: true
    }),
    
    // Separate file for error logs
    new DailyRotateFile({
      filename: path.join(logDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: process.env.LOG_MAX_SIZE || '20m',
      maxFiles: process.env.LOG_MAX_FILES || '30d',
      zippedArchive: true
    }),
    
    // Separate file for access logs
    new DailyRotateFile({
      filename: path.join(logDir, 'access-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'http',
      maxSize: process.env.LOG_MAX_SIZE || '20m',
      maxFiles: process.env.LOG_MAX_FILES || '30d',
      zippedArchive: true
    })
  ],
  
  // Handle uncaught exceptions
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'exceptions.log')
    })
  ],
  
  // Handle unhandled promise rejections
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'rejections.log')
    })
  ]
});

// Add custom methods for structured logging
logger.logRequest = (req, res, responseTime) => {
  const logData = {
    type: 'http_request',
    method: req.method,
    url: req.originalUrl,
    statusCode: res.statusCode,
    responseTime: responseTime,
    userAgent: req.get('User-Agent'),
    ip: req.ip || req.connection.remoteAddress,
    referer: req.get('Referer'),
    userId: req.user?.id,
    sessionId: req.sessionID,
    requestId: req.requestId,
    contentLength: res.get('Content-Length'),
    contentType: res.get('Content-Type')
  };
  
  logger.http('HTTP Request', logData);
};

logger.logError = (error, req = null, additionalData = {}) => {
  const logData = {
    type: 'error',
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    ...additionalData
  };
  
  if (req) {
    logData.request = {
      method: req.method,
      url: req.originalUrl,
      headers: req.headers,
      body: req.body,
      query: req.query,
      params: req.params,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id,
      sessionId: req.sessionID,
      requestId: req.requestId
    };
  }
  
  logger.error('Application Error', logData);
};

logger.logBusinessEvent = (event, data = {}) => {
  const logData = {
    type: 'business_event',
    event,
    ...data,
    timestamp: new Date().toISOString()
  };
  
  logger.info('Business Event', logData);
};

logger.logSecurityEvent = (event, data = {}) => {
  const logData = {
    type: 'security_event',
    event,
    ...data,
    timestamp: new Date().toISOString()
  };
  
  logger.warn('Security Event', logData);
};

logger.logPerformance = (operation, duration, data = {}) => {
  const logData = {
    type: 'performance',
    operation,
    duration,
    ...data,
    timestamp: new Date().toISOString()
  };
  
  logger.info('Performance Metric', logData);
};

module.exports = logger;
