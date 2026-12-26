const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    url: { type: String, required: true },
    isCover: { type: Boolean, default: false },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('PropertyImage', schema);
