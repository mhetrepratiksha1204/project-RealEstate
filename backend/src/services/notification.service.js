const Notification = require('../models/Notification');
const User = require('../models/User');
const Role = require('../models/Role');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');

/** Best effort: a failed notification must never undo the business action behind it. */
async function notify(users, payload) {
  const ids = [...new Set([].concat(users).filter(Boolean).map(String))];
  try {
    await Notification.insertMany(ids.map((user) => ({ user, ...payload })));
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}

async function notifyAdmins(payload) {
  const role = await Role.findOne({ key: 'ADMIN' });
  const admins = await User.find({ role: role && role._id, isActive: true }).distinct('_id');
  return notify(admins, payload);
}

async function list(user, query) {
  const filter = { user: user._id, ...(query.unread === 'true' && { readAt: null }) };
  const [page, unread] = await Promise.all([
    paginate(Notification, filter, query),
    Notification.countDocuments({ user: user._id, readAt: null }),
  ]);
  page.meta.unread = unread;
  return page;
}

async function markRead(user, id) {
  const item = await Notification.findOneAndUpdate({ _id: id, user: user._id }, { readAt: new Date() }, { returnDocument: 'after' });
  if (!item) throw ApiError.notFound('Notification');
  return item;
}

const markAllRead = async (user) => {
  await Notification.updateMany({ user: user._id, readAt: null }, { readAt: new Date() });
};

module.exports = { notify, notifyAdmins, list, markRead, markAllRead };
