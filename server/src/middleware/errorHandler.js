import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`));
}

// Bad requests that Express itself refuses before they reach our own code.
function fromExpress(err) {
  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'BODY_TOO_LARGE', 'The request body is too large.');
  }
  // Others, such as a malformed URL or an unsupported encoding.
  if (err.status >= 400 && err.status < 500) {
    return new ApiError(err.status, 'BAD_REQUEST', 'The request could not be understood.');
  }
  return null;
}

// Express recognises error handlers by their four parameters, so keep `next`.
export function errorHandler(err, req, res, next) {
  let error = err instanceof ApiError ? err : fromExpress(err);

  if (!error) {
    // Log the real cause, but never send internal details to the client.
    console.error(err);
    error = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }

  res.status(error.status).json({
    error: { code: error.code, message: error.message, details: error.details },
  });
}
