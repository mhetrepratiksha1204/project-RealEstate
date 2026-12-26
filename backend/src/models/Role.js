const { Schema, model } = require('mongoose');
const { ROLES, PERMISSIONS } = require('../constants');

const schema = new Schema(
  {
    key: { type: String, enum: Object.values(ROLES), required: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    permissions: [{ type: String, enum: Object.values(PERMISSIONS) }],
    // Permissions this role has already been offered; lets upgrades grant only new defaults.
    knownPermissions: { type: [String], select: false },
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('Role', schema);
