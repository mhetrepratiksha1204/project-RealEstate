const { Schema, model } = require('mongoose');
const { DOCUMENT_TYPES } = require('../constants');

const schema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: DOCUMENT_TYPES, required: true },
    fileName: { type: String, required: true },
    storedName: { type: String, required: true, select: false },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', index: true },
    rental: { type: Schema.Types.ObjectId, ref: 'Rental', index: true },
    shared: { type: Boolean, default: false }, // visible to the other people on the linked record
  },
  { timestamps: true }
);
schema.plugin(require('./plugins'));
module.exports = model('Document', schema);
