const { Schema, model } = require('mongoose');
const { RENTAL_STATUS } = require('../constants');

const schema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
    ...require('./parties')(),
    startDate: { type: Date, required: true },
    termMonths: { type: Number, required: true, min: 1, max: 120 },
    endDate: { type: Date, required: true },
    monthlyRent: { type: Number, required: true, min: 1 },
    deposit: { type: Number, default: 0 },
    terms: { type: String, default: '', maxlength: 2000 },
    status: { type: String, enum: RENTAL_STATUS, default: 'ACTIVE', index: true },
    endedAt: Date,
    endReason: { type: String, default: '' },
    expiryNotifiedAt: Date,
  },
  { timestamps: true }
);
schema.index({ property: 1 }, { unique: true, partialFilterExpression: { status: 'ACTIVE' }, name: 'one_active_rental' });
schema.plugin(require('./plugins'));
module.exports = model('Rental', schema);
