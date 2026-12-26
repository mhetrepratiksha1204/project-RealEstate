const { Schema, model } = require('mongoose');
const { PAYMENT_METHODS, PAYMENT_STATUS } = require('../constants');

const schema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    invoice: { type: Schema.Types.ObjectId, ref: 'Invoice', required: true },
    ...require('./parties')(),
    amount: { type: Number, required: true, min: 1 },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    transactionRef: { type: String, default: '', trim: true, maxlength: 60 },
    paidOn: { type: Date, required: true },
    status: { type: String, enum: PAYMENT_STATUS, default: 'PENDING', index: true },
    rejectionReason: { type: String, default: '' },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
schema.index(
  { invoice: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['PENDING', 'VERIFIED'] } }, name: 'one_live_payment_per_invoice' }
);
schema.plugin(require('./plugins'));
module.exports = model('Payment', schema);
