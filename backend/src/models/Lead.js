const { Schema, model } = require('mongoose');
const { LEAD_STAGES } = require('../constants');

const schema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    phone: { type: String, trim: true, default: '' },
    stage: { type: String, enum: LEAD_STAGES, default: 'NEW' },
    lostReason: { type: String, default: '' },
    history: [
      {
        _id: false,
        stage: { type: String, enum: LEAD_STAGES },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);
schema.index({ agent: 1, stage: 1 });
// One enquiry per buyer and property; repeat contact continues on the same lead.
schema.index({ buyer: 1, property: 1 }, { unique: true });
schema.plugin(require('./plugins'));
module.exports = model('Lead', schema);
