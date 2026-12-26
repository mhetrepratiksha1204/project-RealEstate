const { Schema, model } = require('mongoose');
const { MAINTENANCE_CATEGORIES, PRIORITIES, MAINTENANCE_STATUS } = require('../constants');

const schema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    rental: { type: Schema.Types.ObjectId, ref: 'Rental', required: true, index: true },
    ...require('./parties')(),
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    category: { type: String, enum: MAINTENANCE_CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'MEDIUM' },
    status: { type: String, enum: MAINTENANCE_STATUS, default: 'OPEN', index: true },
    updates: [
      {
        _id: false,
        status: { type: String, enum: MAINTENANCE_STATUS },
        note: { type: String, default: '' },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('MaintenanceRequest', schema);
