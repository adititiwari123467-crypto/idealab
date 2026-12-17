import { ApiError } from '../utils/apiError.js';

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }));
      return next(
        new ApiError(400, 'Validation failed. Please check your input.', 'VALIDATION_ERROR', formatted)
      );
    }
    req[target] = result.data;
    next();
  };
}
