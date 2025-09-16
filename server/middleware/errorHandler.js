const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  // Log the error
  logger.logError(err, req, {
    type: 'unhandled_error',
    errorId: req.requestId
  });

  // Determine error response based on environment
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  let errorResponse = {
    error: {
      message: 'Internal Server Error',
      code: 'INTERNAL_ERROR',
      requestId: req.requestId,
      timestamp: new Date().toISOString()
    }
  };

  // Add stack trace in development
  if (isDevelopment) {
    errorResponse.error.stack = err.stack;
    errorResponse.error.details = err.message;
  }

  // Handle specific error types
  if (err.name === 'ValidationError') {
    errorResponse.error.message = 'Validation Error';
    errorResponse.error.code = 'VALIDATION_ERROR';
    errorResponse.error.details = err.message;
    res.status(400);
  } else if (err.name === 'UnauthorizedError') {
    errorResponse.error.message = 'Unauthorized';
    errorResponse.error.code = 'UNAUTHORIZED';
    res.status(401);
  } else if (err.name === 'ForbiddenError') {
    errorResponse.error.message = 'Forbidden';
    errorResponse.error.code = 'FORBIDDEN';
    res.status(403);
  } else if (err.name === 'NotFoundError') {
    errorResponse.error.message = 'Not Found';
    errorResponse.error.code = 'NOT_FOUND';
    res.status(404);
  } else if (err.name === 'ConflictError') {
    errorResponse.error.message = 'Conflict';
    errorResponse.error.code = 'CONFLICT';
    res.status(409);
  } else if (err.name === 'TooManyRequestsError') {
    errorResponse.error.message = 'Too Many Requests';
    errorResponse.error.code = 'TOO_MANY_REQUESTS';
    res.status(429);
  } else {
    res.status(500);
  }

  // Log business event for error
  logger.logBusinessEvent('error_occurred', {
    errorType: err.name,
    errorCode: errorResponse.error.code,
    statusCode: res.statusCode,
    requestId: req.requestId,
    userId: req.user?.id,
    url: req.originalUrl,
    method: req.method
  });

  res.json(errorResponse);
};

// 404 handler
const notFoundHandler = (req, res) => {
  const errorResponse = {
    error: {
      message: 'Route not found',
      code: 'NOT_FOUND',
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    }
  };

  logger.logBusinessEvent('route_not_found', {
    path: req.originalUrl,
    method: req.method,
    requestId: req.requestId,
    userId: req.user?.id
  });

  res.status(404).json(errorResponse);
};

module.exports = {
  errorHandler,
  notFoundHandler
};
