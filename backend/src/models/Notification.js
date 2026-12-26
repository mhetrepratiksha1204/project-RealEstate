const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    link: { type: String, default: '' }, // relative to the reader's role area, e.g. "leads/123"
    icon: { type: String, default: 'fa-bell' },
    readAt: Date,
  },
  { timestamps: true }
);
schema.index({ user: 1, createdAt: -1 });
schema.plugin(require('./plugins'));
module.exports = model('Notification', schema);
