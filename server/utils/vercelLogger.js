const winston = require('winston');
const { createWriteStream } = require('fs');
const path = require('path');

// Vercel-compatible logger that outputs to stdout for log draining
class VercelLogger {
  constructor() {
    this.isVercel = process.env.VERCEL === '1';
    this.logDrainUrl = process.env.LOG_DRAIN_URL;
    this.logDrainToken = process.env.LOG_DRAIN_TOKEN;
    
    this.setupLogger();
  }

  setupLogger() {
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
          environment: process.env.NODE_ENV || 'production',
          vercel: this.isVercel,
          region: process.env.VERCEL_REGION || 'unknown',
          deployment: process.env.VERCEL_URL || 'local',
          ...meta
        };
        
        // For Vercel, output to stdout for log draining
        if (this.isVercel) {
          return JSON.stringify(logEntry);
        }
        
        // For local development, pretty print
        return `${timestamp} [${level.toUpperCase()}] ${message} ${JSON.stringify(meta)}`;
      })
    );

    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: logFormat,
      defaultMeta: {
        service: 'demo-web-app',
        version: process.env.npm_package_version || '1.0.0',
        vercel: this.isVercel
      },
      transports: this.createTransports()
    });

    // Setup log draining if configured
    if (this.isVercel && this.logDrainUrl) {
      this.setupLogDraining();
    }
  }

  createTransports() {
    const transports = [];

    if (this.isVercel) {
      // On Vercel, only use console transport for log draining
      transports.push(
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          )
        })
      );
    } else {
      // Local development - use file transports
      const logDir = process.env.LOG_FILE_PATH || './logs';
      
      transports.push(
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),
        new winston.transports.File({
          filename: path.join(logDir, 'application.log'),
          maxsize: 10 * 1024 * 1024, // 10MB
          maxFiles: 5
        }),
        new winston.transports.File({
          filename: path.join(logDir, 'error.log'),
          level: 'error',
          maxsize: 10 * 1024 * 1024, // 10MB
          maxFiles: 5
        })
      );
    }

    return transports;
  }

  setupLogDraining() {
    if (!this.logDrainUrl || !this.logDrainToken) {
      console.warn('Log drain URL or token not configured');
      return;
    }

    // Create a custom transport for log draining
    const LogDrainTransport = winston.Transport;
    
    class VercelLogDrainTransport extends LogDrainTransport {
      constructor(options) {
        super(options);
        this.logDrainUrl = options.logDrainUrl;
        this.logDrainToken = options.logDrainToken;
        this.batchSize = options.batchSize || 10;
        this.flushInterval = options.flushInterval || 5000;
        this.batch = [];
        
        // Flush logs periodically
        setInterval(() => {
          this.flush();
        }, this.flushInterval);
      }

      log(info, callback) {
        this.batch.push(info);
        
        if (this.batch.length >= this.batchSize) {
          this.flush();
        }
        
        callback();
      }

      async flush() {
        if (this.batch.length === 0) return;

        try {
          const logs = this.batch.splice(0, this.batchSize);
          
          const response = await fetch(this.logDrainUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.logDrainToken}`,
              'User-Agent': 'Demo-Web-App-LogDrain/1.0.0'
            },
            body: JSON.stringify({
              logs: logs,
              metadata: {
                source: 'demo-web-app',
                timestamp: new Date().toISOString(),
                batchSize: logs.length,
                region: process.env.VERCEL_REGION,
                deployment: process.env.VERCEL_URL
              }
            })
          });

          if (!response.ok) {
            console.error(`Log drain failed: ${response.status} ${response.statusText}`);
          }
        } catch (error) {
          console.error('Log drain error:', error.message);
        }
      }
    }

    this.logger.add(new VercelLogDrainTransport({
      logDrainUrl: this.logDrainUrl,
      logDrainToken: this.logDrainToken,
      batchSize: 10,
      flushInterval: 5000
    }));
  }

  // Enterprise logging methods
  logRequest(req, res, responseTime) {
    this.logger.info('HTTP Request', {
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
    });
  }

  logBusinessEvent(event, data = {}) {
    this.logger.info('Business Event', {
      type: 'business_event',
      event,
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  logSecurityEvent(event, data = {}) {
    this.logger.warn('Security Event', {
      type: 'security_event',
      event,
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  logPerformance(operation, duration, data = {}) {
    this.logger.info('Performance Metric', {
      type: 'performance',
      operation,
      duration,
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  logError(error, req = null, additionalData = {}) {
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

    this.logger.error('Application Error', logData);
  }

  // Standard winston methods
  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }
}

module.exports = new VercelLogger();
