const mongoose = require('mongoose');
const Property = require('../models/Property');
const PropertyCategory = require('../models/PropertyCategory');
const Lead = require('../models/Lead');
const { BuyerProfile } = require('../models/profiles');
const { AVAILABILITY, LISTING_TYPES, FURNISHING } = require('../constants');
const reviewService = require('./review.service');
const ApiError = require('../utils/ApiError');
const { contains, paginate } = require('../utils/http');

const PUBLISHED = { approvalStatus: 'APPROVED' };
const CARD = [{ path: 'category', select: 'name icon isResidential' }, { path: 'images' }];
const DETAIL = [...CARD, { path: 'agent', select: 'name email phone' }];
const HIDDEN = '-owner -reviewedBy -reviewedAt -rejectionReason';
const SORTS = { newest: '-createdAt', priceAsc: 'price', priceDesc: '-price', area: '-areaSqft', popular: '-views' };

function search(query) {
  const filter = { ...PUBLISHED, availability: AVAILABILITY.includes(query.availability) ? query.availability : 'AVAILABLE' };
  if (LISTING_TYPES.includes(query.listingType)) filter.listingType = query.listingType;
  if (FURNISHING.includes(query.furnishing)) filter.furnishing = query.furnishing;
  if (query.city) filter['address.city'] = query.city;
  if (query.category) filter.category = query.category;
  if (Number(query.bedrooms)) filter.bedrooms = { $gte: Number(query.bedrooms) };
  if (Number(query.minPrice) || Number(query.maxPrice)) {
    filter.price = {
      ...(Number(query.minPrice) && { $gte: Number(query.minPrice) }),
      ...(Number(query.maxPrice) && { $lte: Number(query.maxPrice) }),
    };
  }
  if (query.amenities) filter.amenities = { $all: String(query.amenities).split(',') };
  if (query.q) filter.$or = ['title', 'address.city', 'address.locality'].map((f) => ({ [f]: contains(query.q) }));
  return paginate(Property, filter, {
    page: query.page, limit: query.limit || 9, sort: `${SORTS[query.sort] || SORTS.newest} _id`, populate: CARD, select: HIDDEN,
  });
}

async function filterOptions() {
  const [cities, amenities, categories] = await Promise.all([
    Property.distinct('address.city', PUBLISHED),
    Property.distinct('amenities', PUBLISHED),
    PropertyCategory.find({ isActive: true }).sort('name'),
  ]);
  return { cities, amenities, categories };
}

async function detail(user, id) {
  const property = await Property.findOneAndUpdate({ _id: id, ...PUBLISHED }, { $inc: { views: 1 } }, { returnDocument: 'after', timestamps: false })
    .select(HIDDEN).populate(DETAIL);
  if (!property) throw ApiError.notFound('Property');
  const [similar, lead, reviews] = await Promise.all([
    Property.find({
      ...PUBLISHED, availability: 'AVAILABLE', _id: { $ne: id }, listingType: property.listingType,
      $or: [{ category: property.category }, { 'address.city': property.address.city }],
    }).select(HIDDEN).limit(3).populate(CARD),
    Lead.findOne({ buyer: user._id, property: id }).select('stage'),
    reviewService.forListing(property),
  ]);
  return { property, similar, lead, reviews };
}

async function compare(ids = '') {
  const list = String(ids).split(',').filter((id) => mongoose.isValidObjectId(id)).slice(0, 4);
  const found = await Property.find({ _id: { $in: list }, ...PUBLISHED }).select(HIDDEN).populate(DETAIL);
  return list.map((id) => found.find((p) => p.id === id)).filter(Boolean);
}

async function wishlist(user) {
  const profile = await BuyerProfile.findOne({ user: user._id })
    .populate({ path: 'wishlist', match: PUBLISHED, select: HIDDEN, populate: CARD });
  return profile ? profile.wishlist : [];
}

async function addToWishlist(user, id) {
  if (!(await Property.exists({ _id: id, ...PUBLISHED }))) throw ApiError.notFound('Property');
  await BuyerProfile.updateOne({ user: user._id }, { $addToSet: { wishlist: id } }, { upsert: true });
}

const removeFromWishlist = async (user, id) => {
  await BuyerProfile.updateOne({ user: user._id }, { $pull: { wishlist: id } });
};

module.exports = { search, filterOptions, detail, compare, wishlist, addToWishlist, removeFromWishlist };
