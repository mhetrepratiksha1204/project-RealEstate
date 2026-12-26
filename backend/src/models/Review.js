const { Schema, model } = require('mongoose');

const rating = (required) => ({ type: Number, min: 1, max: 5, required });
const schema = new Schema(
  {
    ...require('./parties')(),
    rating: rating(true),
    agentRating: rating(false),
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);
schema.index({ buyer: 1, property: 1 }, { unique: true });
schema.plugin(require('./plugins'));
module.exports = model('Review', schema);
