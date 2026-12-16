const AppError = require('../utils/AppError');
const config = require('../config/env');

// Runs when no route matched.
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Single place where every error becomes a JSON response: { success: false, message }.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong.';

  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'That record already exists.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON.';
  }

  if (statusCode >= 500 && !err.isOperational) {
    if (config.nodeEnv !== 'test') console.error(err);
    if (config.nodeEnv === 'production') message = 'Internal server error.';
  }

  res.status(statusCode).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
