import { ApiError } from '../utils/ApiError.js';

// Checks req.body against a zod schema and replaces it with the cleaned result.
// `details` maps each invalid field to its first message, for display in forms.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = {};
      for (const issue of result.error.issues) {
        details[issue.path.join('.')] ??= issue.message;
      }
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', details);
    }
    req.body = result.data;
    next();
  };
}
