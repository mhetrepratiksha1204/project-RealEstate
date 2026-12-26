const jwt = require('jsonwebtoken');
const User = require('../models/User');
const userService = require('./user.service');
const ApiError = require('../utils/ApiError');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const signToken = (user) =>
  jwt.sign({ sub: user.id, v: user.tokenVersion }, jwtSecret, { expiresIn: jwtExpiresIn, algorithm: 'HS256' });

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash').populate('role');
  if (!user || !(await user.checkPassword(password))) throw ApiError.unauthorized('Incorrect email or password');
  if (!user.isActive) throw ApiError.forbidden('This account is deactivated. Contact the administrator');
  user.lastLoginAt = new Date();
  await user.save();
  return { token: signToken(user), user: await userService.withProfile(user) };
}

async function register(data) {
  await userService.create(data);
  return login(data);
}

const logout = async (user) => {
  await User.updateOne({ _id: user._id }, { $inc: { tokenVersion: 1 } });
};

async function changePassword(current, { currentPassword, newPassword }) {
  const user = await User.findById(current._id).select('+passwordHash');
  if (!(await user.checkPassword(currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  await user.setPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();
  return { token: signToken(user) };
}

module.exports = { login, register, logout, changePassword };
