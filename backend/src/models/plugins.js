/** Shared JSON shape: `id` instead of `_id`, no `__v`. */
module.exports = function toJsonPlugin(schema) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
      delete ret._id;
      delete ret.passwordHash;
      delete ret.tokenVersion;
      delete ret.knownPermissions;
      return ret;
    },
  });
};
