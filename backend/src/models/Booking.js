const { Schema, model } = require('mongoose');
const { BOOKING_STATUS } = require('../constants');

const schema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    lead: { type: Schema.Types.ObjectId, ref: 'Lead', required: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    offerAmount: { type: Number, required: true, min: 1 },
    moveInDate: Date,
    note: { type: String, default: '', maxlength: 500 },
    status: { type: String, enum: BOOKING_STATUS, default: 'REQUESTED', index: true },
    decisionReason: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    confirmedAt: Date,
  },
  { timestamps: true }
);
// The database itself refuses a second approved/confirmed booking on one property.
schema.index(
  { property: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['APPROVED', 'CONFIRMED'] } }, name: 'one_active_booking' }
);
schema.plugin(require('./plugins'));
module.exports = model('Booking', schema);
