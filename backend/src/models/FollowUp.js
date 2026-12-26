const { Schema, model } = require('mongoose');
const { FOLLOW_UP_TYPES } = require('../constants');

const schema = new Schema(
  {
    lead: { type: Schema.Types.ObjectId, ref: 'Lead', required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: FOLLOW_UP_TYPES, required: true },
    notes: { type: String, required: true, trim: true, maxlength: 1000 },
    dueAt: Date, // absent means it only records something that already happened
    completedAt: Date,
    remindedAt: Date,
  },
  { timestamps: true }
);
schema.index({ agent: 1, completedAt: 1, dueAt: 1 });
schema.plugin(require('./plugins'));
module.exports = model('FollowUp', schema);
