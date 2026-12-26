const { Schema, model } = require('mongoose');
const { VISIT_STATUS } = require('../constants');

const schema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    lead: { type: Schema.Types.ObjectId, ref: 'Lead', required: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User' },
    scheduledAt: { type: Date, required: true },
    status: { type: String, enum: VISIT_STATUS, default: 'REQUESTED' },
    buyerNote: { type: String, default: '', maxlength: 500 },
    agentNote: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);
schema.index({ agent: 1, scheduledAt: 1 });
schema.plugin(require('./plugins'));
module.exports = model('SiteVisit', schema);
