const Counter = require('../models/Counter');
const Rental = require('../models/Rental');
const Tenant = require('../models/Tenant');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const { RENTAL_STATUS, MAINTENANCE_STATUS, PRIORITIES, ROLES } = require('../constants');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { DAY, addMonths, monthly } = require('../utils/dates');
const { scope, propertyScope } = require('./access');
const { notify } = require('./notification.service');
const billing = require('./billing.service');

const DETAILS = [...billing.PARTIES, { path: 'tenant' }];
const endOf = (start, months) => new Date(addMonths(start, months).getTime() - DAY);

// ---- agreements

/** Confirmed rental bookings that still need an agreement. */
async function awaitingAgreement(user) {
  const done = await Rental.distinct('booking');
  const bookings = await Booking.find({ ...scope(user), status: 'CONFIRMED', _id: { $nin: done } }).populate(billing.PARTIES);
  return bookings.filter((b) => b.property.listingType === 'RENT');
}

async function create(user, { booking: bookingId, startDate, termMonths, monthlyRent, terms, tenant = {} }) {
  const booking = await Booking.findOne({ _id: bookingId, ...scope(user) }).populate('property');
  if (!booking) throw ApiError.notFound('Booking');
  if (booking.status !== 'CONFIRMED' || booking.property.listingType !== 'RENT') throw ApiError.conflict('Only a confirmed rental booking can have an agreement');
  if (startDate < new Date(Date.now() - 60 * DAY)) throw ApiError.badRequest('The start date can be at most 60 days ago', [{ field: 'startDate', message: 'Choose a date within the last 60 days or later' }]);

  const deposit = await Invoice.findOne({ booking: bookingId, type: 'BOOKING', status: 'PAID' });
  const tenantRecord = await Tenant.findOneAndUpdate({ user: booking.buyer, owner: booking.owner }, { $set: tenant }, { returnDocument: 'after', upsert: true, runValidators: true });
  let rental;
  try {
    rental = await Rental.create({
      reference: await Counter.next('RNT'), booking: bookingId, tenant: tenantRecord._id, ...billing.partiesOf(booking),
      startDate, termMonths, endDate: endOf(startDate, termMonths), monthlyRent, deposit: deposit ? deposit.total : 0, terms,
    });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('This property already has an active agreement');
    throw err;
  }
  await notify(rental.buyer, { title: 'Rental agreement created', message: booking.property.title, link: `rentals/${rental.id}`, icon: 'fa-key' });
  await billing.raiseRentInvoices(rental);
  return rental.populate(DETAILS);
}

function list(user, query) {
  const filter = scope(user);
  if (RENTAL_STATUS.includes(query.status)) filter.status = query.status;
  return paginate(Rental, filter, { page: query.page, limit: query.limit, sort: 'status -startDate', populate: DETAILS });
}

async function findScoped(user, id) {
  const rental = await Rental.findOne({ _id: id, ...scope(user) });
  if (!rental) throw ApiError.notFound('Rental');
  return rental;
}

async function get(user, id) {
  const rental = await (await findScoped(user, id)).populate(DETAILS);
  const seesMoney = user.role.permissions.includes('payments:read');
  const [invoices, maintenance] = await Promise.all([
    seesMoney ? Invoice.find({ rental: id }).sort('-dueDate') : [],
    MaintenanceRequest.find({ rental: id }).sort('-createdAt'),
  ]);
  return { rental, invoices, maintenance };
}

async function renew(user, id, { months, monthlyRent }) {
  const rental = await findScoped(user, id);
  if (rental.status !== 'ACTIVE') throw ApiError.conflict('Only an active agreement can be renewed');
  if (rental.termMonths + months > 120) throw ApiError.badRequest('An agreement can run for up to 120 months');
  // Bill everything owed at the current rent before the new rent takes effect.
  await billing.raiseRentInvoices(rental);
  rental.set({ termMonths: rental.termMonths + months, monthlyRent, expiryNotifiedAt: undefined });
  rental.endDate = endOf(rental.startDate, rental.termMonths);
  await rental.save();
  await billing.raiseRentInvoices(rental);
  await notify(rental.buyer, { title: 'Rental agreement renewed', message: `Now ends ${rental.endDate.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })}`, link: `rentals/${id}`, icon: 'fa-key' });
  return rental.populate(DETAILS);
}

/** Ends the tenancy and puts the property back on the market. Rent already due stays payable. */
async function end(user, id, { reason }) {
  const rental = await Rental.findOneAndUpdate(
    { _id: id, ...scope(user), status: 'ACTIVE' }, { status: 'ENDED', endedAt: new Date(), endReason: reason }, { returnDocument: 'after' }
  );
  if (!rental) throw ApiError.conflict('This agreement is not active');
  const inReview = await Payment.find({ status: 'PENDING', buyer: rental.buyer }).distinct('invoice');
  await Promise.all([
    Invoice.updateMany({ rental: id, status: 'DUE', dueDate: { $gt: new Date() }, _id: { $nin: inReview } }, { status: 'VOID' }),
    Booking.updateOne({ _id: rental.booking }, { status: 'COMPLETED' }),
    Property.updateOne({ _id: rental.property, availability: 'RENTED' }, { availability: 'AVAILABLE' }),
  ]);
  await notify([rental.buyer, rental.owner], { title: 'Rental agreement ended', message: `${rental.reference}: ${reason}`, link: `rentals/${id}`, icon: 'fa-key' });
  return rental.populate(DETAILS);
}

/** Figures for the rental dashboard. */
async function summary(user) {
  const mine = scope(user);
  const monthStart = new Date(new Date().toISOString().slice(0, 8) + '01');
  const sum = async (match) => {
    const [row] = await Invoice.aggregate([{ $match: { ...mine, type: 'RENT', ...match } }, { $group: { _id: null, total: { $sum: '$total' } } }]);
    return row ? row.total : 0;
  };
  const units = { ...propertyScope(user), listingType: 'RENT', approvalStatus: 'APPROVED' };
  const [occupied, listed, collected, outstanding, overdue, income, upcoming, openMaintenance] = await Promise.all([
    Rental.countDocuments({ ...mine, status: 'ACTIVE' }),
    Property.countDocuments({ ...units, availability: 'AVAILABLE' }),
    sum({ status: 'PAID', paidAt: { $gte: monthStart } }),
    sum({ status: 'DUE' }),
    sum({ status: 'DUE', dueDate: { $lt: new Date() } }),
    monthly(Invoice, { ...mine, type: 'RENT', status: 'PAID' }, 'paidAt', { value: '$total' }),
    Invoice.find({ ...mine, type: 'RENT', status: 'DUE' }).sort('dueDate').limit(5).populate(billing.PARTIES),
    MaintenanceRequest.countDocuments({ ...mine, status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
  ]);
  return { occupied, vacant: listed, collected, outstanding, overdue, income, upcoming, openMaintenance };
}

// ---- tenants

async function listTenants(user, query) {
  const filter = user.role.key === ROLES.ADMIN ? {} : { owner: user._id };
  const page = await paginate(Tenant, filter, { page: query.page, limit: query.limit, populate: [{ path: 'user', select: 'name email phone' }, { path: 'owner', select: 'name' }] });
  const rentals = await Rental.find({ tenant: { $in: page.items.map((t) => t._id) } }).sort('status -startDate').populate('property', 'title');
  page.items = page.items.map((t) => ({ ...t.toJSON(), rentals: rentals.filter((r) => r.tenant.equals(t._id)) }));
  return page;
}

async function updateTenant(user, id, data) {
  const filter = { _id: id, ...(user.role.key !== ROLES.ADMIN && { owner: user._id }) };
  const tenant = await Tenant.findOneAndUpdate(filter, data, { returnDocument: 'after', runValidators: true });
  if (!tenant) throw ApiError.notFound('Tenant');
  return tenant;
}

// ---- maintenance

const REQUEST_DETAILS = [...billing.PARTIES, { path: 'updates.by', select: 'name' }];
const OPEN = ['OPEN', 'IN_PROGRESS'];

async function requestMaintenance(user, { rental: rentalId, title, description, category, priority }) {
  const rental = await findScoped(user, rentalId);
  if (rental.status !== 'ACTIVE') throw ApiError.conflict('This rental agreement has ended');
  const request = await MaintenanceRequest.create({
    reference: await Counter.next('MNT'), rental: rentalId, ...billing.partiesOf(rental), title, description, category, priority,
    updates: [{ status: 'OPEN', by: user._id }],
  });
  await notify([rental.owner, rental.agent], { title: 'Maintenance request', message: `${request.reference}: ${title}`, link: 'maintenance', icon: 'fa-screwdriver-wrench' });
  return request.populate(REQUEST_DETAILS);
}

function listMaintenance(user, query) {
  const filter = scope(user);
  if (MAINTENANCE_STATUS.includes(query.status)) filter.status = query.status;
  if (PRIORITIES.includes(query.priority)) filter.priority = query.priority;
  return paginate(MaintenanceRequest, filter, { page: query.page, limit: query.limit, populate: REQUEST_DETAILS });
}

async function updateMaintenance(user, id, { status, note = '' }) {
  const isBuyer = user.role.key === ROLES.BUYER;
  if (isBuyer && status !== 'CANCELLED') throw ApiError.forbidden('Tenants can only cancel a request');
  const request = await MaintenanceRequest.findOneAndUpdate(
    { _id: id, ...scope(user), status: { $in: isBuyer ? ['OPEN'] : OPEN } },
    { status, $push: { updates: { status, note, by: user._id, at: new Date() } } },
    { returnDocument: 'after' }
  );
  if (!request) throw ApiError.conflict('This request can no longer be changed');
  await notify(isBuyer ? [request.owner, request.agent] : request.buyer, {
    title: `Maintenance ${status.replace('_', ' ').toLowerCase()}`, message: `${request.reference}: ${note || request.title}`, link: 'maintenance', icon: 'fa-screwdriver-wrench',
  });
  return request.populate(REQUEST_DETAILS);
}

/** Moves current tenancies and open requests to another agent, or to none. */
async function changeAgent(match, agentId) {
  const change = agentId ? { agent: agentId } : { $unset: { agent: 1 } };
  await Promise.all([
    Rental.updateMany({ ...match, status: 'ACTIVE' }, change),
    MaintenanceRequest.updateMany({ ...match, status: { $in: OPEN } }, change),
  ]);
}

module.exports = {
  awaitingAgreement, create, list, get, renew, end, summary, listTenants, updateTenant, requestMaintenance, listMaintenance, updateMaintenance, changeAgent,
};
