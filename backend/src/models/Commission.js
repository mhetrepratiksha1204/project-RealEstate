const { Schema, model } = require('mongoose');
const { COMMISSION_STATUS } = require('../constants');

const schema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    ...require('./parties')(),
    baseAmount: { type: Number, required: true },
    rate: { type: Number, required: true }, // copied from the agent's profile when earned
    amount: { type: Number, required: true },
    status: { type: String, enum: COMMISSION_STATUS, default: 'PENDING', index: true },
    paidAt: Date,
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('Commission', schema);
