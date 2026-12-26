const { validationResult, matchedData } = require('express-validator');
const ApiError = require('../utils/ApiError');

/** Runs the rules, then replaces the body with only the fields the rules name. */
module.exports = (rules) => [
  ...rules,
  (req, _res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
      return next(ApiError.badRequest(errors[0].message, errors));
    }
    req.body = matchedData(req, { locations: ['body'] });
    return next();
  },
];
