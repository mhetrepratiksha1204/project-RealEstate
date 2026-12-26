const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
    description: { type: String, default: '', maxlength: 200 },
    icon: { type: String, default: 'fa-building' },
    // Plots and offices have no bedrooms; the listing form reads this.
    isResidential: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('PropertyCategory', schema);
