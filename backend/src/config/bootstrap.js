const Role = require('../models/Role');
const { ROLES, PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } = require('../constants');

const DESCRIPTIONS = {
  ADMIN: 'Runs the platform: users, approvals, assignments and bookings',
  AGENT: 'Works leads from first call to confirmed booking',
  BUYER: 'Searches, saves, visits and books properties',
  SELLER: 'Lists properties and reviews booking requests',
};

// The permissions that existed before roles tracked what they had been offered.
const ORIGINAL = Object.values(PERMISSIONS).slice(0, Object.values(PERMISSIONS).indexOf(PERMISSIONS.RENTALS_READ));

/**
 * Creates missing roles. On an existing role it only adds defaults for permissions introduced
 * since the last start, so anything an admin removed stays removed.
 */
module.exports = async function ensureRoles() {
  const all = Object.values(PERMISSIONS);
  for (const key of Object.values(ROLES)) {
    const defaults = DEFAULT_ROLE_PERMISSIONS[key];
    const role = await Role.findOne({ key }).select('+knownPermissions');
    if (!role) {
      await Role.create({
        key, name: key[0] + key.slice(1).toLowerCase(), description: DESCRIPTIONS[key], permissions: defaults, knownPermissions: all,
      });
      continue;
    }
    const known = role.knownPermissions && role.knownPermissions.length ? role.knownPermissions : ORIGINAL;
    const added = defaults.filter((p) => !known.includes(p));
    await Role.updateOne({ key }, { $addToSet: { permissions: { $each: added } }, $set: { knownPermissions: all } });
  }
};
