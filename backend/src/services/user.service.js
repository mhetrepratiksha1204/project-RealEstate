const User = require('../models/User');
const Role = require('../models/Role');
const Property = require('../models/Property');
const { byRole, fieldsByRole } = require('../models/profiles');
const { ROLES, PERMISSIONS } = require('../constants');
const ApiError = require('../utils/ApiError');
const { contains, paginate } = require('../utils/http');

const pick = (source = {}, fields) =>
  Object.fromEntries(fields.filter((f) => source[f] !== undefined).map((f) => [f, source[f]]));

async function roleByKey(key) {
  const role = await Role.findOne({ key });
  if (!role) throw new Error(`Role ${key} is missing; the database was not initialised`);
  return role;
}

async function withProfile(user) {
  const Profile = byRole[user.role.key];
  const profile = Profile ? await Profile.findOne({ user: user._id }).select('-wishlist') : null;
  return { ...user.toJSON(), profile };
}

async function saveProfile(user, data, { selfService = false } = {}) {
  const key = user.role.key;
  if (!byRole[key]) return;
  // Agents must not set their own commission.
  const fields = fieldsByRole[key].filter((f) => !(selfService && f === 'commissionRate'));
  await byRole[key].updateOne({ user: user._id }, { $set: pick(data, fields) }, { upsert: true, runValidators: true });
}

async function create({ name, email, phone, password, role: roleKey, profile }) {
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');
  const role = await roleByKey(roleKey);
  const user = new User({ name, email, phone, role: role._id });
  await user.setPassword(password);
  await user.save();
  user.role = role;
  await saveProfile(user, profile);
  return withProfile(user);
}

async function find(id) {
  const user = await User.findById(id).populate('role');
  if (!user) throw ApiError.notFound('User');
  return user;
}

async function list(query) {
  const filter = {};
  if (ROLES[query.role]) filter.role = (await roleByKey(query.role))._id;
  if (query.status) filter.isActive = query.status === 'active';
  if (query.q) filter.$or = ['name', 'email', 'phone'].map((f) => ({ [f]: contains(query.q) }));
  const page = await paginate(User, filter, { page: query.page, limit: query.limit, populate: 'role' });
  page.items = await Promise.all(page.items.map(withProfile));
  return page;
}

async function update(user, { name, phone, profile }, options) {
  user.name = name;
  if (phone !== undefined && phone !== null) user.phone = phone;
  await user.save();
  if (profile) await saveProfile(user, profile, options);
  return withProfile(user);
}

async function setStatus(actor, id, isActive) {
  if (actor.id === String(id)) throw ApiError.badRequest('You cannot deactivate your own account');
  const user = await find(id);
  user.isActive = isActive;
  if (!isActive) user.tokenVersion += 1;
  await user.save();
  if (!isActive && user.role.key === ROLES.AGENT) {
    // Return open work to the admin's unassigned queue.
    await require('./lead.service').releaseAgent(user._id);
    await Property.updateMany({ agent: user._id }, { $unset: { agent: 1 } });
    await require('./rental.service').changeAgent({ agent: user._id }, null);
  }
  return withProfile(user);
}

async function activeAgent(id) {
  const agent = await find(id);
  if (agent.role.key !== ROLES.AGENT || !agent.isActive) throw ApiError.badRequest('Choose an active agent');
  return agent;
}

const listRoles = async () => {
  const [roles, counts] = await Promise.all([
    Role.find().sort('createdAt'),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);
  return roles.map((r) => ({ ...r.toJSON(), userCount: (counts.find((c) => c._id.equals(r._id)) || { count: 0 }).count }));
};

async function setPermissions(id, permissions) {
  const role = await Role.findById(id);
  if (!role) throw ApiError.notFound('Role');
  if (role.key === ROLES.ADMIN && ![PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE].every((p) => permissions.includes(p))) {
    throw ApiError.badRequest('Admins must keep user and role management, or nobody could restore it');
  }
  role.permissions = [...new Set(permissions)];
  return role.save();
}

module.exports = { create, find, list, update, setStatus, activeAgent, withProfile, listRoles, setPermissions };
