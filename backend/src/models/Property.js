const { Schema, model } = require('mongoose');
const { LISTING_TYPES, FURNISHING, APPROVAL_STATUS, AVAILABILITY } = require('../constants');

const schema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: Schema.Types.ObjectId, ref: 'PropertyCategory', required: true },
    listingType: { type: String, enum: LISTING_TYPES, required: true },
    price: { type: Number, required: true, min: 1 }, // monthly rent when listingType is RENT
    areaSqft: { type: Number, required: true, min: 1 },
    bedrooms: { type: Number, min: 0, default: 0 },
    bathrooms: { type: Number, min: 0, default: 0 },
    furnishing: { type: String, enum: FURNISHING, default: 'UNFURNISHED' },
    address: {
      line: { type: String, required: true, trim: true },
      locality: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      pincode: { type: String, required: true, trim: true },
    },
    amenities: [{ type: String, trim: true }],
    highlights: [{ _id: false, label: { type: String, required: true }, value: { type: String, required: true } }],
    approvalStatus: { type: String, enum: APPROVAL_STATUS, default: 'DRAFT' },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    availability: { type: String, enum: AVAILABILITY, default: 'AVAILABLE' },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Marketplace queries always pin the two statuses, then narrow by city and price.
schema.index({ approvalStatus: 1, availability: 1, listingType: 1, 'address.city': 1, price: 1 });
schema.index({ category: 1 });
schema.virtual('images', {
  ref: 'PropertyImage', localField: '_id', foreignField: 'property', options: { sort: { isCover: -1, createdAt: 1 } },
});
schema.plugin(require('./plugins'));
module.exports = model('Property', schema);
