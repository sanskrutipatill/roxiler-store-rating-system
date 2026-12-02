const AppError = require('../utils/AppError');

function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'body';
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      const firstMessage =
        result.error.issues[0]?.message || 'Validation failed';
      return next(
        new AppError(firstMessage, 400, 'VALIDATION_ERROR', fieldErrors)
      );
    }

    req.body = result.data;
    return next();
  };
}

module.exports = { validateBody };
