const Review = require('../models/Review');
const SiteVisit = require('../models/SiteVisit');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { scope } = require('./access');
const { notify } = require('./notification.service');
const { PEOPLE } = require('./lead.service');

/** Properties the buyer has visited or booked. Only these can be reviewed. */
async function interactedIds(user) {
  const [visited, booked] = await Promise.all([
    SiteVisit.find({ buyer: user._id, status: 'COMPLETED' }).distinct('property'),
    Booking.find({ buyer: user._id, status: { $in: ['CONFIRMED', 'COMPLETED'] } }).distinct('property'),
  ]);
  return [...visited, ...booked];
}

async function eligible(user) {
  const reviewed = await Review.find({ buyer: user._id }).distinct('property');
  return Property.find({ _id: { $in: await interactedIds(user), $nin: reviewed } }).select('title address price listingType agent').populate('images').populate('agent', 'name');
}

async function create(user, { property: propertyId, rating, agentRating, comment }) {
  if (!(await interactedIds(user)).some((id) => String(id) === propertyId)) throw ApiError.forbidden('You can review a property after a completed visit or a confirmed booking');
  const property = await Property.findById(propertyId);
  let review;
  try {
    review = await Review.create({ property: propertyId, buyer: user._id, owner: property.owner, agent: property.agent, rating, comment, ...(property.agent && { agentRating }) });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('You have already reviewed this property');
    throw err;
  }
  await notify([property.owner, property.agent], { title: `New ${rating}-star review`, message: property.title, link: 'reviews', icon: 'fa-star' });
  return review.populate(PEOPLE);
}

function list(user, query) {
  const filter = scope(user);
  if (['1', '2', '3', '4', '5'].includes(query.rating)) filter.rating = Number(query.rating);
  return paginate(Review, filter, { page: query.page, limit: query.limit, populate: PEOPLE });
}

async function setHidden(id, hidden) {
  const review = await Review.findByIdAndUpdate(id, { hidden }, { returnDocument: 'after' });
  if (!review) throw ApiError.notFound('Review');
  return review.populate(PEOPLE);
}

const average = async (match, field) => {
  const [row] = await Review.aggregate([{ $match: { ...match, hidden: false, [field]: { $ne: null } } }, { $group: { _id: null, average: { $avg: `$${field}` }, count: { $sum: 1 } } }]);
  return row ? { average: Math.round(row.average * 10) / 10, count: row.count } : { average: 0, count: 0 };
};

/** Published reviews for a listing page. Buyers appear by first name only. */
async function forListing(property) {
  const [summary, agent, items] = await Promise.all([
    average({ property: property._id }, 'rating'),
    property.agent ? average({ agent: property.agent._id }, 'agentRating') : { average: 0, count: 0 },
    Review.find({ property: property._id, hidden: false }).sort('-createdAt').limit(10).populate('buyer', 'name'),
  ]);
  return {
    ...summary, agent,
    items: items.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, author: r.buyer.name.split(' ')[0] })),
  };
}

module.exports = { eligible, create, list, setHidden, forListing };
