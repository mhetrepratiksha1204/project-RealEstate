const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { jwtSecret } = require('../config/env');

/** Verifies the bearer token and loads the user with their role and permissions. */
module.exports = async function authenticate(req, _res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw ApiError.unauthorized('Your session has expired. Please sign in again');
    }

    const user = await User.findById(payload.sub).populate('role');
    if (!user || !user.isActive || user.tokenVersion !== payload.v) {
      throw ApiError.unauthorized('Your session has expired. Please sign in again');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
