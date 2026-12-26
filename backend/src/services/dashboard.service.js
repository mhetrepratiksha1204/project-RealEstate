const Property = require('../models/Property');
const User = require('../models/User');
const Lead = require('../models/Lead');
const FollowUp = require('../models/FollowUp');
const SiteVisit = require('../models/SiteVisit');
const Booking = require('../models/Booking');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const Commission = require('../models/Commission');
const Notification = require('../models/Notification');
const { BuyerProfile } = require('../models/profiles');
const { LEAD_STAGES, CLOSED_STAGES } = require('../constants');
const { scope, propertyScope } = require('./access');
const { monthly } = require('../utils/dates');
const { PEOPLE } = require('./lead.service');
const { DETAILS } = require('./property.service');

const OPEN_VISITS = { $in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'] };

async function byStage(match) {
  const rows = await Lead.aggregate([{ $match: match }, { $group: { _id: '$stage', total: { $sum: 1 } } }]);
  return LEAD_STAGES.map((stage) => ({ stage, total: (rows.find((r) => r._id === stage) || { total: 0 }).total }));
}

const card = (label, value, icon, link, format = 'number') => ({ label, value, icon, link, format });
const upcomingVisits = (match) =>
  SiteVisit.find({ ...match, status: OPEN_VISITS, scheduledAt: { $gte: new Date() } }).sort('scheduledAt').limit(5).populate(PEOPLE);
const saleValue = async (match) => {
  const [row] = await Booking.aggregate([
    { $match: { ...match, status: 'CONFIRMED' } },
    { $lookup: { from: 'properties', localField: 'property', foreignField: '_id', as: 'p' } },
    { $match: { 'p.listingType': 'SALE' } },
    { $group: { _id: null, total: { $sum: '$offerAmount' } } },
  ]);
  return row ? row.total : 0;
};

const builders = {
  async ADMIN() {
    const [live, pending, users, unassigned, bookings, value, stages, enquiries, pendingListings] = await Promise.all([
      Property.countDocuments({ approvalStatus: 'APPROVED', availability: 'AVAILABLE' }),
      Property.countDocuments({ approvalStatus: 'PENDING' }),
      User.countDocuments({ isActive: true }),
      Lead.countDocuments({ agent: null, stage: { $nin: CLOSED_STAGES } }),
      Booking.countDocuments({ status: { $in: ['REQUESTED', 'APPROVED'] } }),
      saleValue({}),
      byStage({}),
      monthly(Lead, {}, 'createdAt'),
      Property.find({ approvalStatus: 'PENDING' }).sort('updatedAt').limit(4).populate(DETAILS),
    ]);
    return {
      cards: [
        card('Confirmed sales', value, 'fa-indian-rupee-sign', 'bookings', 'money'),
        card('Live listings', live, 'fa-house', 'properties'),
        card('Open bookings', bookings, 'fa-file-signature', 'bookings'),
        card('Active users', users, 'fa-users', 'users'),
      ],
      tasks: [
        { label: 'Listings awaiting approval', count: pending, link: 'properties', params: { approvalStatus: 'PENDING' } },
        { label: 'Leads without an agent', count: unassigned, link: 'leads', params: { unassigned: 'true' } },
      ],
      stages, enquiries, properties: pendingListings,
    };
  },

  async AGENT(user) {
    const mine = { agent: user._id };
    const now = new Date();
    const [open, converted, listings, visits, overdue, unconfirmed, stages, enquiries, upcoming] = await Promise.all([
      Lead.countDocuments({ ...mine, stage: { $nin: CLOSED_STAGES } }),
      Lead.countDocuments({ ...mine, stage: 'CONVERTED' }),
      Property.countDocuments(propertyScope(user)),
      SiteVisit.countDocuments({ ...mine, status: OPEN_VISITS, scheduledAt: { $gte: now } }),
      FollowUp.countDocuments({ ...mine, completedAt: null, dueAt: { $lt: now, $ne: null } }),
      SiteVisit.countDocuments({ ...mine, status: 'REQUESTED' }),
      byStage(mine),
      monthly(Lead, mine, 'createdAt'),
      upcomingVisits(mine),
    ]);
    return {
      cards: [
        card('Open leads', open, 'fa-filter', 'leads'),
        card('Upcoming visits', visits, 'fa-calendar-days', 'site-visits'),
        card('Converted leads', converted, 'fa-circle-check', 'crm'),
        card('My properties', listings, 'fa-house', 'properties'),
      ],
      tasks: [
        { label: 'Overdue follow-ups', count: overdue, link: 'follow-ups', params: { view: 'overdue' } },
        { label: 'Visits to confirm', count: unconfirmed, link: 'site-visits', params: { status: 'REQUESTED' } },
      ],
      stages, enquiries, visits: upcoming,
    };
  },

  async BUYER(user) {
    const mine = { buyer: user._id };
    const [profile, enquiries, visitCount, bookings, approved, visits, latest] = await Promise.all([
      BuyerProfile.findOne({ user: user._id }),
      Lead.countDocuments(mine),
      SiteVisit.countDocuments({ ...mine, status: OPEN_VISITS, scheduledAt: { $gte: new Date() } }),
      Booking.countDocuments(mine),
      Booking.countDocuments({ ...mine, status: 'APPROVED' }),
      upcomingVisits(mine),
      Property.find({ approvalStatus: 'APPROVED', availability: 'AVAILABLE' }).sort('-createdAt').limit(3).select('-owner').populate(DETAILS.slice(0, 2)),
    ]);
    return {
      cards: [
        card('Saved properties', profile ? profile.wishlist.length : 0, 'fa-heart', 'wishlist'),
        card('Enquiries sent', enquiries, 'fa-paper-plane', 'leads'),
        card('Upcoming visits', visitCount, 'fa-calendar-days', 'site-visits'),
        card('Booking requests', bookings, 'fa-file-signature', 'bookings'),
      ],
      tasks: [{ label: 'Approved bookings awaiting confirmation', count: approved, link: 'bookings', params: { status: 'APPROVED' } }],
      visits, properties: latest,
    };
  },

  async SELLER(user) {
    const mine = { owner: user._id };
    const [live, pending, rejected, enquiryCount, requests, views, stages, enquiries, properties] = await Promise.all([
      Property.countDocuments({ ...mine, approvalStatus: 'APPROVED' }),
      Property.countDocuments({ ...mine, approvalStatus: 'PENDING' }),
      Property.countDocuments({ ...mine, approvalStatus: 'REJECTED' }),
      Lead.countDocuments(mine),
      Booking.countDocuments({ ...mine, status: 'REQUESTED' }),
      Property.aggregate([{ $match: mine }, { $group: { _id: null, total: { $sum: '$views' } } }]),
      byStage(mine),
      monthly(Lead, mine, 'createdAt'),
      Property.find(mine).sort('-updatedAt').limit(3).populate(DETAILS),
    ]);
    return {
      cards: [
        card('Live listings', live, 'fa-house', 'properties'),
        card('Awaiting approval', pending, 'fa-hourglass-half', 'properties'),
        card('Interested buyers', enquiryCount, 'fa-user-group', 'leads'),
        card('Listing views', views.length ? views[0].total : 0, 'fa-eye', 'properties'),
      ],
      tasks: [
        { label: 'Booking requests to review', count: requests, link: 'bookings', params: { status: 'REQUESTED' } },
        { label: 'Rejected listings to fix', count: rejected, link: 'properties', params: { approvalStatus: 'REJECTED' } },
      ],
      stages, enquiries, properties,
    };
  },
};

/** Tasks that depend on what the role may do rather than on which role it is. */
async function moneyAndUpkeepTasks(user) {
  const mine = scope(user);
  const can = (p) => user.role.permissions.includes(p);
  const task = async (allowed, label, Model, filter, link, params) =>
    allowed ? { label, link, params, count: await Model.countDocuments({ ...mine, ...filter }) } : null;
  const tasks = await Promise.all([
    task(can('payments:verify'), 'Payments to verify', Payment, { status: 'PENDING' }, 'payments', { status: 'PENDING' }),
    task(can('payments:record') && !can('payments:verify'), 'Invoices to pay', Invoice, { status: 'DUE' }, 'invoices', { status: 'DUE' }),
    task(can('maintenance:manage'), 'New maintenance requests', MaintenanceRequest, { status: 'OPEN' }, 'maintenance', { status: 'OPEN' }),
    task(can('commissions:manage'), 'Commissions to pay', Commission, { status: 'PENDING' }, 'commissions', { status: 'PENDING' }),
  ]);
  return tasks.filter(Boolean);
}

async function get(user) {
  const [data, activity, extra] = await Promise.all([
    builders[user.role.key](user),
    Notification.find({ user: user._id }).sort('-createdAt').limit(6),
    moneyAndUpkeepTasks(user),
  ]);
  return { ...data, tasks: [...data.tasks, ...extra], activity };
}

module.exports = { get };
