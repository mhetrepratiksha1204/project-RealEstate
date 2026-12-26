const { ROLES } = require('../constants');

/** Limits CRM records to the ones the user takes part in. Admins see everything. */
function scope(user) {
  const field = { [ROLES.AGENT]: 'agent', [ROLES.BUYER]: 'buyer', [ROLES.SELLER]: 'owner' }[user.role.key];
  return field ? { [field]: user._id } : {};
}

/** Sellers manage what they own; agents what they own or are assigned to. */
function propertyScope(user) {
  if (user.role.key === ROLES.ADMIN) return {};
  if (user.role.key === ROLES.AGENT) return { $or: [{ agent: user._id }, { owner: user._id }] };
  return { owner: user._id };
}

module.exports = { scope, propertyScope };
