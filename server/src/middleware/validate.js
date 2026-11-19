const { HttpError } = require('../utils/httpError');

// validate(schema) checks req.body with a zod schema and replaces it with the cleaned data
module.exports = (schema, where = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[where]);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path.join('.') || '_'] = issue.message;
    return next(new HttpError(400, 'Please check the highlighted fields', 'VALIDATION', { fields }));
  }
  req[where] = result.data;
  next();
};
