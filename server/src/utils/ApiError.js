// An error that is safe to show to the user. Anything else becomes a generic 500.
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// A problem with one form field that only the controller can find.
export function invalidField(field, message) {
  return new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
    [field]: message,
  });
}
