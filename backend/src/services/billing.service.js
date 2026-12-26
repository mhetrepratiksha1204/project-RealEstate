const Counter = require('../models/Counter');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Commission = require('../models/Commission');
const { AgentProfile } = require('../models/profiles');
const C = require('../constants');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { DAY, addMonths } = require('../utils/dates');
const { scope } = require('./access');
const { notify } = require('./notification.service');
const { PEOPLE } = require('./lead.service');

const PARTIES = [...PEOPLE, { path: 'owner', select: 'name email phone' }];
const isDuplicate = (err) => err.code === 11000;
const partiesOf = ({ property, buyer, owner, agent }) => ({
  property: property._id || property, buyer: buyer._id || buyer, owner: owner._id || owner, agent: agent ? agent._id || agent : undefined,
});

// ---- invoices

const suggestedBookingAmount = (listingType, offer) =>
  Math.max(1, Math.round(listingType === 'RENT' ? offer * C.RENT_DEPOSIT_MONTHS : (offer * C.SALE_BOOKING_PERCENT) / 100));

/** Creates the booking's invoice, or returns the one it already has. */
async function ensureBookingInvoice(booking, amount) {
  const existing = await Invoice.findOne({ booking: booking._id, type: 'BOOKING' });
  if (existing) return existing;
  const { listingType } = booking.property;
  const total = amount || suggestedBookingAmount(listingType, booking.offerAmount);
  try {
    return await Invoice.create({
      number: await Counter.next('INV'), type: 'BOOKING', booking: booking._id, ...partiesOf(booking), total,
      items: [{ label: listingType === 'RENT' ? 'Security deposit' : 'Booking amount', amount: total }],
      dueDate: new Date(Date.now() + 7 * DAY),
    });
  } catch (err) {
    if (isDuplicate(err)) return Invoice.findOne({ booking: booking._id, type: 'BOOKING' });
    throw err;
  }
}

/** Raises every rent invoice that is due within the lead time and not yet raised. Safe to repeat. */
async function raiseRentInvoices(rental, now = new Date()) {
  const horizon = new Date(now.getTime() + C.RENT_INVOICE_LEAD_DAYS * DAY);
  const billed = await Invoice.find({ rental: rental._id, type: 'RENT' }).distinct('month');
  const raised = [];
  for (let month = 0; month < rental.termMonths; month += 1) {
    const dueDate = addMonths(rental.startDate, month);
    if (dueDate > horizon) break;
    if (billed.includes(month)) continue;
    const until = new Date(addMonths(rental.startDate, month + 1).getTime() - DAY);
    const day = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    try {
      raised.push(await Invoice.create({
        number: await Counter.next('INV'), type: 'RENT', rental: rental._id, month, ...partiesOf(rental), dueDate, total: rental.monthlyRent,
        items: [{ label: `Rent, ${day(dueDate)} to ${day(until)}`, amount: rental.monthlyRent }],
      }));
    } catch (err) {
      if (!isDuplicate(err)) throw err;
    }
  }
  if (raised.length) {
    await notify(rental.buyer._id || rental.buyer, {
      title: 'Rent invoice ready', message: raised.map((i) => i.number).join(', '), icon: 'fa-file-invoice',
      link: raised.length === 1 ? `invoices/${raised[0].id}` : 'invoices',
    });
  }
  return raised;
}

function listInvoices(user, query) {
  const filter = scope(user);
  if (C.INVOICE_STATUS.includes(query.status)) filter.status = query.status;
  if (query.status === 'OVERDUE') Object.assign(filter, { status: 'DUE', dueDate: { $lt: new Date() } });
  if (C.INVOICE_TYPES.includes(query.type)) filter.type = query.type;
  if (query.rental) filter.rental = query.rental;
  return paginate(Invoice, filter, { page: query.page, limit: query.limit, sort: '-dueDate -_id', populate: PARTIES });
}

async function getInvoice(user, id) {
  const invoice = await Invoice.findOne({ _id: id, ...scope(user) }).populate([
    ...PARTIES, { path: 'booking', select: 'reference' }, { path: 'rental', select: 'reference' },
  ]);
  if (!invoice) throw ApiError.notFound('Invoice');
  const payments = await Payment.find({ invoice: id }).sort('-createdAt').populate('recordedBy verifiedBy', 'name');
  return { invoice, payments };
}

/** Closes a cancelled booking's invoice: refunds it if paid, otherwise voids it. */
async function closeBookingInvoice(bookingId) {
  const invoice = await Invoice.findOne({ booking: bookingId, type: 'BOOKING' });
  if (!invoice) return;
  const wasPaid = invoice.status === 'PAID';
  invoice.status = wasPaid ? 'REFUNDED' : 'VOID';
  await invoice.save();
  await Payment.updateMany(
    { invoice: invoice._id, status: wasPaid ? 'VERIFIED' : 'PENDING' },
    wasPaid ? { status: 'REFUNDED' } : { status: 'REJECTED', rejectionReason: 'The booking was cancelled' }
  );
}

const isBookingPaid = async (bookingId) => !!(await Invoice.exists({ booking: bookingId, type: 'BOOKING', status: 'PAID' }));

// ---- payments

const PAYMENT_DETAILS = [...PARTIES, { path: 'invoice', select: 'number type status' }];

async function settle(payment) {
  const invoice = await Invoice.findOneAndUpdate({ _id: payment.invoice, status: 'DUE' }, { status: 'PAID', paidAt: payment.paidOn }, { returnDocument: 'after' });
  if (!invoice) {
    await Payment.updateOne({ _id: payment._id }, { status: 'REJECTED', rejectionReason: 'The invoice is no longer due' });
    throw ApiError.conflict('This invoice is no longer due');
  }
  await notify([invoice.buyer, invoice.owner], { title: 'Payment received', message: `${invoice.number} is paid`, link: `invoices/${invoice.id}`, icon: 'fa-circle-check' });
}

/** Buyers report a payment for the owner to verify; owners and admins record one they already hold. */
async function recordPayment(user, { invoice: invoiceId, method, transactionRef, paidOn }) {
  const invoice = await Invoice.findOne({ _id: invoiceId, ...scope(user) });
  if (!invoice) throw ApiError.notFound('Invoice');
  if (invoice.status !== 'DUE') throw ApiError.conflict(`This invoice is ${invoice.status.toLowerCase()}`);
  const byBuyer = user.role.key === C.ROLES.BUYER;
  let payment;
  try {
    payment = await Payment.create({
      reference: await Counter.next('PAY'), invoice: invoice._id, ...partiesOf(invoice), amount: invoice.total, method, transactionRef, paidOn,
      recordedBy: user._id, status: byBuyer ? 'PENDING' : 'VERIFIED', ...(!byBuyer && { verifiedBy: user._id }),
    });
  } catch (err) {
    if (isDuplicate(err)) throw ApiError.conflict('A payment for this invoice is already waiting to be verified');
    throw err;
  }
  if (byBuyer) await notify(invoice.owner, { title: 'Payment to verify', message: `${user.name} paid ${invoice.number}`, link: `invoices/${invoice.id}`, icon: 'fa-indian-rupee-sign' });
  else await settle(payment);
  return payment.populate(PAYMENT_DETAILS);
}

function listPayments(user, query) {
  const filter = scope(user);
  if (C.PAYMENT_STATUS.includes(query.status)) filter.status = query.status;
  return paginate(Payment, filter, { page: query.page, limit: query.limit, populate: PAYMENT_DETAILS });
}

async function reviewPayment(user, id, { decision, reason = '' }) {
  const payment = await Payment.findOneAndUpdate(
    { _id: id, ...scope(user), status: 'PENDING' },
    { status: decision, rejectionReason: decision === 'REJECTED' ? reason : '', verifiedBy: user._id },
    { returnDocument: 'after' }
  );
  if (!payment) throw ApiError.conflict('This payment is not waiting to be verified');
  if (decision === 'VERIFIED') await settle(payment);
  else await notify(payment.buyer, { title: 'Payment rejected', message: `${payment.reference}: ${reason}`, link: `invoices/${payment.invoice}`, icon: 'fa-circle-xmark' });
  return payment.populate(PAYMENT_DETAILS);
}

// ---- commissions

/** Earned once, when a booking is confirmed. Agents earn nothing on their own listings. */
async function earnCommission(booking) {
  if (!booking.agent || String(booking.agent._id) === String(booking.owner)) return;
  const profile = await AgentProfile.findOne({ user: booking.agent._id });
  const rate = profile ? profile.commissionRate : 0;
  if (!rate) return;
  const baseAmount = booking.offerAmount * (booking.property.listingType === 'RENT' ? C.RENT_COMMISSION_MONTHS : 1);
  const amount = Math.round((baseAmount * rate) / 100);
  try {
    await Commission.create({ booking: booking._id, ...partiesOf(booking), baseAmount, rate, amount });
  } catch (err) {
    if (isDuplicate(err)) return;
    throw err;
  }
  await notify(booking.agent._id, { title: 'Commission earned', message: booking.property.title, link: 'commissions', icon: 'fa-percent' });
}

async function listCommissions(user, query) {
  const mine = scope(user);
  const filter = { ...mine, ...(C.COMMISSION_STATUS.includes(query.status) && { status: query.status }) };
  const [page, totals] = await Promise.all([
    paginate(Commission, filter, { page: query.page, limit: query.limit, populate: [...PARTIES, { path: 'booking', select: 'reference' }] }),
    Commission.aggregate([{ $match: mine }, { $group: { _id: '$status', total: { $sum: '$amount' } } }]),
  ]);
  page.meta.totals = Object.fromEntries(C.COMMISSION_STATUS.map((s) => [s, (totals.find((t) => t._id === s) || { total: 0 }).total]));
  return page;
}

async function payCommission(id) {
  const item = await Commission.findOneAndUpdate({ _id: id, status: 'PENDING' }, { status: 'PAID', paidAt: new Date() }, { returnDocument: 'after' });
  if (!item) throw ApiError.conflict('This commission is already paid');
  await notify(item.agent, { title: 'Commission paid', message: `₹${item.amount.toLocaleString('en-IN')}`, link: 'commissions', icon: 'fa-percent' });
  return item;
}

module.exports = {
  PARTIES, partiesOf, ensureBookingInvoice, raiseRentInvoices, listInvoices, getInvoice, closeBookingInvoice, isBookingPaid,
  recordPayment, listPayments, reviewPayment, earnCommission, listCommissions, payCommission,
};
