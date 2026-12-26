const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    occupants: { type: Number, min: 1, max: 30, default: 1 },
    occupation: { type: String, default: '', maxlength: 80 },
    emergencyName: { type: String, default: '', maxlength: 80 },
    emergencyPhone: { type: String, default: '' },
  },
  { timestamps: true }
);
schema.index({ user: 1, owner: 1 }, { unique: true });
schema.plugin(require('./plugins'));
module.exports = model('Tenant', schema);
