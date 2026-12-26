const crypto = require('crypto');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const Invoice = require('../models/Invoice');
const { BOOKING_STATUS, ROLES } = require('../constants');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { scope } = require('./access');
const { notify, notifyAdmins } = require('./notification.service');
const leadService = require('./lead.service');
const billing = require('./billing.service');

const OPEN = ['REQUESTED', 'APPROVED'];
const reference = () => `BK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

const tell = (booking, users, title, message) =>
  notify(users, { title, message: message || `${booking.reference} · ${booking.property.title}`, link: 'bookings', icon: 'fa-file-signature' });

async function create(user, { property: propertyId, offerAmount, moveInDate, note }) {
  const property = await leadService.availableProperty(propertyId);
  if (await Booking.exists({ buyer: user._id, property: propertyId, status: { $in: OPEN } })) {
    throw ApiError.conflict('You already have an open booking request for this property');
  }
  const { lead } = await leadService.ensureLead(user, property, { message: note || 'Requested a booking' });
  const booking = await Booking.create({
    reference: reference(), property: propertyId, lead: lead._id, buyer: user._id, owner: property.owner, agent: lead.agent,
    offerAmount, moveInDate, note: note || '',
  });
  await leadService.advance(lead._id, 'NEGOTIATION', user._id);
  await booking.populate(leadService.PEOPLE);
  await tell(booking, [property.owner, lead.agent], 'New booking request');
  await notifyAdmins({ title: 'New booking request', message: `${booking.reference} · ${property.title}`, link: 'bookings', icon: 'fa-file-signature' });
  return booking;
}

async function list(user, query) {
  const filter = scope(user);
  if (BOOKING_STATUS.includes(query.status)) filter.status = query.status;
  const page = await paginate(Booking, filter, { page: query.page, limit: query.limit, populate: leadService.PEOPLE });
  const invoices = await Invoice.find({ booking: { $in: page.items.map((b) => b._id) }, type: 'BOOKING' }).select('booking number status total');
  page.items = page.items.map((b) => ({ ...b.toJSON(), invoice: invoices.find((i) => i.booking.equals(b._id)) }));
  return page;
}

/** Changes status only if it is still what we expect, so two people cannot both act. */
async function transition(user, id, from, change) {
  const filter = { _id: id, ...scope(user) };
  const booking = await Booking.findOneAndUpdate({ ...filter, status: { $in: from } }, change, { returnDocument: 'after' });
  if (booking) return booking.populate(leadService.PEOPLE);
  const current = await Booking.findOne(filter);
  if (!current) throw ApiError.notFound('Booking');
  throw ApiError.conflict(`This booking is already ${current.status.toLowerCase()}`);
}

async function review(user, id, { decision, reason = '', bookingAmount }) {
  let booking;
  try {
    booking = await transition(user, id, ['REQUESTED'], { status: decision, decisionReason: reason, reviewedBy: user._id });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('Another booking is already approved for this property');
    throw err;
  }
  if (decision === 'APPROVED') {
    await Property.updateOne({ _id: booking.property._id }, { availability: 'RESERVED' });
    const invoice = await billing.ensureBookingInvoice(booking, bookingAmount);
    await notify(booking.buyer._id, { title: 'Booking invoice ready', message: `Pay ${invoice.number} to secure the property`, link: `invoices/${invoice.id}`, icon: 'fa-file-invoice' });
  }
  await tell(booking, [booking.buyer._id, booking.agent && booking.agent._id], `Booking ${decision.toLowerCase()}`, reason && `${booking.reference}: ${reason}`);
  return booking;
}

async function confirm(user, id) {
  const pending = await Booking.findOne({ _id: id, ...scope(user), status: 'APPROVED' }).populate(leadService.PEOPLE);
  if (pending && !(await billing.isBookingPaid(id))) {
    await billing.ensureBookingInvoice(pending);
    throw ApiError.conflict('Record and verify the booking payment first');
  }
  const booking = await transition(user, id, ['APPROVED'], { status: 'CONFIRMED', confirmedAt: new Date() });
  await Property.updateOne({ _id: booking.property._id }, { availability: booking.property.listingType === 'RENT' ? 'RENTED' : 'SOLD' });
  await leadService.advance(booking.lead, 'CONVERTED', user._id);
  await billing.earnCommission(booking);
  await tell(booking, [booking.buyer._id, booking.owner, booking.agent && booking.agent._id], 'Booking confirmed');

  const others = await Booking.find({ property: booking.property._id, status: 'REQUESTED' }).populate(leadService.PEOPLE);
  const reason = 'The property was booked by another buyer';
  await Booking.updateMany({ _id: { $in: others.map((o) => o._id) }, status: 'REQUESTED' }, { status: 'REJECTED', decisionReason: reason });
  await Promise.all(others.map((o) => tell(o, o.buyer._id, 'Booking rejected', `${o.reference}: ${reason}`)));
  return Booking.findById(id).populate(leadService.PEOPLE);
}

async function cancel(user, id) {
  if (![ROLES.BUYER, ROLES.ADMIN].includes(user.role.key)) throw ApiError.forbidden('Only the buyer or an admin can cancel a booking');
  const before = await Booking.findOne({ _id: id, ...scope(user) });
  if (user.role.key === ROLES.BUYER && (await billing.isBookingPaid(id))) {
    throw ApiError.conflict('You have already paid for this booking. Ask an admin to cancel and refund it');
  }
  const booking = await transition(user, id, OPEN, { status: 'CANCELLED' });
  await billing.closeBookingInvoice(id);
  if (before.status === 'APPROVED') await Property.updateOne({ _id: booking.property._id, availability: 'RESERVED' }, { availability: 'AVAILABLE' });
  await tell(booking, [booking.buyer._id, booking.owner, booking.agent && booking.agent._id], 'Booking cancelled');
  return booking;
}

module.exports = { create, list, review, confirm, cancel };
