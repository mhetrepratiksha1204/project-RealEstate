const { Schema } = require('mongoose');

const user = (options) => ({ type: Schema.Types.ObjectId, ref: 'User', ...options });

/** Who a record belongs to. services/access.js filters on these names. */
module.exports = () => ({
  property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  buyer: user({ required: true, index: true }),
  owner: user({ required: true, index: true }),
  agent: user({ index: true }),
});
