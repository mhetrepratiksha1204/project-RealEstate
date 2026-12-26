const Property = require('../models/Property');
const Lead = require('../models/Lead');
const Booking = require('../models/Booking');
const Rental = require('../models/Rental');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const C = require('../constants');
const ApiError = require('../utils/ApiError');
const { DAY, addMonths, monthly } = require('../utils/dates');
const { scope, propertyScope } = require('./access');

const parseDay = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw ApiError.badRequest('Choose valid report dates');
  return date;
};

/** Counts per status, in the given order, with zeroes for statuses that did not occur. */
async function countBy(Model, match, field, order, value = 1) {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, total: { $sum: value } } }]);
  return order.map((name) => ({ name, total: (rows.find((r) => r._id === name) || { total: 0 }).total }));
}

async function byCategory(match) {
  const rows = await Property.aggregate([
    { $match: match }, { $group: { _id: '$category', total: { $sum: 1 } } },
    { $lookup: { from: 'propertycategories', localField: '_id', foreignField: '_id', as: 'category' } }, { $sort: { total: -1 } },
  ]);
  return rows.map((r) => ({ name: r.category[0] ? r.category[0].name : 'Unknown', total: r.total }));
}

/** Leads received and converted per agent, best first. */
async function byAgent(match) {
  const rows = await Lead.aggregate([
    { $match: { ...match, agent: { $type: 'objectId' } } },
    { $group: { _id: '$agent', leads: { $sum: 1 }, converted: { $sum: { $cond: [{ $eq: ['$stage', 'CONVERTED'] }, 1, 0] } }, lost: { $sum: { $cond: [{ $eq: ['$stage', 'LOST'] }, 1, 0] } } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } }, { $sort: { converted: -1, leads: -1 } }, { $limit: 20 },
  ]);
  return rows.map((r) => ({ name: r.user[0] ? r.user[0].name : 'Unknown', leads: r.leads, converted: r.converted, lost: r.lost }));
}

async function get(user, query) {
  const to = new Date(parseDay(query.to, new Date(new Date().toISOString().slice(0, 10))).getTime() + DAY - 1);
  const from = parseDay(query.from, addMonths(new Date(to.toISOString().slice(0, 8) + '01'), -5));
  if (from > to) throw ApiError.badRequest('The start date must be before the end date');
  if (to - from > 3 * 366 * DAY) throw ApiError.badRequest('Choose a range of up to three years');

  const mine = scope(user);
  const created = { createdAt: { $gte: from, $lte: to } };
  const sees = user.role.permissions.includes('payments:read');
  const [approval, categories, stages, agents, leadsByMonth, bookings, bookedValue, activeRentals, endedRentals, billed, collected, methods] = await Promise.all([
    countBy(Property, { ...propertyScope(user), ...created }, 'approvalStatus', C.APPROVAL_STATUS),
    byCategory({ ...propertyScope(user), ...created }),
    countBy(Lead, { ...mine, ...created }, 'stage', C.LEAD_STAGES),
    user.role.key === C.ROLES.SELLER ? [] : byAgent({ ...mine, ...created }),
    monthly(Lead, mine, 'createdAt', { from, to }),
    countBy(Booking, { ...mine, ...created }, 'status', C.BOOKING_STATUS),
    monthly(Booking, { ...mine, status: { $in: ['CONFIRMED', 'COMPLETED'] } }, 'confirmedAt', { from, to }),
    Rental.countDocuments({ ...mine, startDate: { $lte: to }, status: 'ACTIVE' }),
    Rental.countDocuments({ ...mine, endedAt: { $gte: from, $lte: to } }),
    sees ? countBy(Invoice, { ...mine, dueDate: { $gte: from, $lte: to } }, 'status', C.INVOICE_STATUS, '$total') : [],
    sees ? monthly(Payment, { ...mine, status: 'VERIFIED' }, 'paidOn', { from, to, value: '$amount' }) : [],
    sees ? countBy(Payment, { ...mine, status: 'VERIFIED', paidOn: { $gte: from, $lte: to } }, 'method', C.PAYMENT_METHODS, '$amount') : [],
  ]);
  return {
    from, to, properties: { approval, categories }, leads: { stages, agents, monthly: leadsByMonth },
    bookings: { status: bookings, monthly: bookedValue }, rentals: { active: activeRentals, ended: endedRentals },
    payments: sees ? { invoices: billed, monthly: collected, methods } : null,
  };
}

module.exports = { get };
