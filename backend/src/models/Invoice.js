const { Schema, model } = require('mongoose');
const { INVOICE_TYPES, INVOICE_STATUS } = require('../constants');

const schema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    type: { type: String, enum: INVOICE_TYPES, required: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    rental: { type: Schema.Types.ObjectId, ref: 'Rental' },
    month: Number, // 0-based month of the tenancy, for RENT
    ...require('./parties')(),
    items: [{ _id: false, label: { type: String, required: true }, amount: { type: Number, required: true } }],
    total: { type: Number, required: true, min: 1 },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: INVOICE_STATUS, default: 'DUE' },
    paidAt: Date,
    overdueNotifiedAt: Date,
  },
  { timestamps: true }
);
schema.index({ status: 1, dueDate: 1 });
// Billing can run twice at once without charging anyone twice.
schema.index({ booking: 1 }, { unique: true, partialFilterExpression: { type: 'BOOKING' }, name: 'one_invoice_per_booking' });
schema.index({ rental: 1, month: 1 }, { unique: true, partialFilterExpression: { type: 'RENT' }, name: 'one_rent_invoice_per_month' });
schema.virtual('overdue').get(function overdue() { return this.status === 'DUE' && this.dueDate < new Date(); });
schema.plugin(require('./plugins'));
module.exports = model('Invoice', schema);
