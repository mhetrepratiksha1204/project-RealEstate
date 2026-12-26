const ApiError = require('../utils/ApiError');

/** Allows the request if the user's role currently holds any of the given permissions. */
module.exports = (...permissions) => (req, _res, next) =>
  next(permissions.some((p) => req.user.role.permissions.includes(p)) ? undefined : ApiError.forbidden());
