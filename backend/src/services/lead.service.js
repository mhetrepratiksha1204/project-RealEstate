const Lead = require('../models/Lead');
const FollowUp = require('../models/FollowUp');
const SiteVisit = require('../models/SiteVisit');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { LEAD_STAGES, CLOSED_STAGES } = require('../constants');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { scope } = require('./access');
const { notify, notifyAdmins } = require('./notification.service');

const PEOPLE = [
  { path: 'property', select: 'title price listingType address availability', populate: { path: 'images' } },
  { path: 'buyer', select: 'name email phone' },
  { path: 'agent', select: 'name email phone' },
];
const OPEN = { $nin: CLOSED_STAGES };
const OPEN_VISITS = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'];
const OPEN_BOOKINGS = ['REQUESTED', 'APPROVED'];

async function availableProperty(id) {
  const property = await Property.findOne({ _id: id, approvalStatus: 'APPROVED' });
  if (!property) throw ApiError.notFound('Property');
  if (property.availability !== 'AVAILABLE') throw ApiError.conflict('This property is no longer available');
  return property;
}

function moveTo(lead, stage, by) {
  lead.stage = stage;
  if (stage !== 'LOST') lead.lostReason = '';
  lead.history.push({ stage, by });
}

/** Finds the buyer's lead on a property, reopening a closed one, or creates it. */
async function ensureLead(user, property, { message, phone }) {
  const existing = await Lead.findOne({ buyer: user._id, property: property._id });
  if (existing && !CLOSED_STAGES.includes(existing.stage)) return { lead: existing, isNew: false };

  const lead = existing || new Lead({ buyer: user._id, property: property._id });
  lead.set({ message, phone: phone || user.phone, owner: property.owner, agent: property.agent });
  moveTo(lead, 'NEW', user._id);
  await lead.save();

  const note = { message: `${user.name} is interested in ${property.title}`, link: `leads/${lead.id}`, icon: 'fa-user-plus' };
  if (property.agent) await notify(property.agent, { title: 'New lead assigned to you', ...note });
  else await notifyAdmins({ title: 'New lead needs an agent', ...note });
  if (String(property.owner) !== String(property.agent)) await notify(property.owner, { title: 'New enquiry on your property', ...note });
  return { lead, isNew: true };
}

async function create(user, { property: propertyId, message, phone }) {
  const property = await availableProperty(propertyId);
  const { lead, isNew } = await ensureLead(user, property, { message, phone });
  if (!isNew) throw ApiError.conflict('You have already enquired about this property');
  return lead.populate(PEOPLE);
}

function list(user, query) {
  const filter = scope(user);
  if (LEAD_STAGES.includes(query.stage)) filter.stage = query.stage;
  if (query.unassigned === 'true') Object.assign(filter, { agent: null, stage: OPEN });
  if (query.property) filter.property = query.property;
  return paginate(Lead, filter, { page: query.page, limit: query.limit, sort: '-updatedAt', populate: PEOPLE });
}

async function findScoped(user, id) {
  const lead = await Lead.findOne({ _id: id, ...scope(user) });
  if (!lead) throw ApiError.notFound('Lead');
  return lead;
}

async function get(user, id) {
  const lead = await (await findScoped(user, id)).populate([...PEOPLE, { path: 'history.by', select: 'name' }]);
  const isStaff = ['ADMIN', 'AGENT'].includes(user.role.key);
  const [followUps, visits, bookings] = await Promise.all([
    // Call notes are internal; buyers and sellers do not see them.
    isStaff ? FollowUp.find({ lead: id }).sort('-createdAt').populate('agent', 'name') : [],
    SiteVisit.find({ lead: id }).sort('-scheduledAt'),
    Booking.find({ lead: id }).sort('-createdAt'),
  ]);
  return { lead, followUps, visits, bookings };
}

/** Pipeline board: every stage with its count and most recently touched leads. */
async function pipeline(user) {
  const filter = scope(user);
  return Promise.all(
    LEAD_STAGES.map(async (stage) => {
      const [total, leads] = await Promise.all([
        Lead.countDocuments({ ...filter, stage }),
        Lead.find({ ...filter, stage }).sort('-updatedAt').limit(25).populate(PEOPLE),
      ]);
      return { stage, total, leads };
    })
  );
}

async function changeStage(user, id, { stage, lostReason }) {
  const lead = await findScoped(user, id);
  if (lead.stage === stage) return lead.populate(PEOPLE);
  if (stage === 'CONVERTED') throw ApiError.badRequest('A lead converts when its booking is confirmed');
  if (lead.stage === 'CONVERTED') throw ApiError.conflict('A converted lead cannot change stage');
  if (stage === 'LOST' && (await Booking.exists({ lead: id, status: { $in: OPEN_BOOKINGS } }))) {
    throw ApiError.conflict('Resolve the open booking before closing this lead');
  }
  moveTo(lead, stage, user._id);
  if (stage === 'LOST') lead.lostReason = lostReason;
  await lead.save();
  return lead.populate(PEOPLE);
}

/** Moves a lead forward when a visit or booking implies progress; never backwards. */
async function advance(leadId, stage, by) {
  const lead = await Lead.findById(leadId);
  if (!lead || LEAD_STAGES.indexOf(lead.stage) >= LEAD_STAGES.indexOf(stage)) return;
  moveTo(lead, stage, by);
  await lead.save();
}

/** Visits, bookings and pending reminders follow the lead to its new agent. */
async function handOver(leadIds, agentId) {
  const change = agentId ? { agent: agentId } : { $unset: { agent: 1 } };
  const inLeads = { lead: { $in: leadIds } };
  await Promise.all([
    Lead.updateMany({ _id: { $in: leadIds } }, change),
    SiteVisit.updateMany({ ...inLeads, status: { $in: OPEN_VISITS } }, change),
    Booking.updateMany({ ...inLeads, status: { $in: OPEN_BOOKINGS } }, change),
    agentId && FollowUp.updateMany({ ...inLeads, completedAt: null, dueAt: { $ne: null } }, change),
  ]);
}

async function assign(id, agentId) {
  const agent = await require('./user.service').activeAgent(agentId);
  const lead = await Lead.findById(id);
  if (!lead) throw ApiError.notFound('Lead');
  if (CLOSED_STAGES.includes(lead.stage)) throw ApiError.conflict('This lead is closed');
  await handOver([lead._id], agent._id);
  await notify(agent._id, { title: 'New lead assigned to you', message: 'Contact the buyer to get started', link: `leads/${id}`, icon: 'fa-user-plus' });
  return Lead.findById(id).populate(PEOPLE);
}

const adoptUnassigned = async (property, agentId) =>
  handOver(await Lead.find({ property, agent: null, stage: OPEN }).distinct('_id'), agentId);

const releaseAgent = async (agentId) =>
  handOver(await Lead.find({ agent: agentId, stage: OPEN }).distinct('_id'), null);

// ---- follow-ups

async function addFollowUp(user, data) {
  const lead = await findScoped(user, data.lead);
  if (CLOSED_STAGES.includes(lead.stage)) throw ApiError.conflict('This lead is closed');
  const followUp = await FollowUp.create({ ...data, agent: lead.agent || user._id });
  if (data.type !== 'NOTE' && !data.dueAt) await advance(lead._id, 'CONTACTED', user._id);
  return followUp.populate('agent', 'name');
}

function listFollowUps(user, query) {
  const filter = { ...scope(user), dueAt: { $ne: null } };
  const now = new Date();
  if (query.view === 'done') filter.completedAt = { $ne: null };
  else filter.completedAt = null;
  if (query.view === 'overdue') filter.dueAt = { $lt: now };
  if (query.view === 'upcoming') filter.dueAt = { $gte: now };
  return paginate(FollowUp, filter, {
    page: query.page, limit: query.limit, sort: query.view === 'done' ? '-completedAt' : 'dueAt',
    populate: [{ path: 'agent', select: 'name' }, { path: 'lead', populate: PEOPLE }],
  });
}

async function completeFollowUp(user, id) {
  const item = await FollowUp.findOneAndUpdate({ _id: id, ...scope(user), completedAt: null }, { completedAt: new Date() }, { returnDocument: 'after' });
  if (!item) throw ApiError.notFound('Open follow-up');
  if (item.type !== 'NOTE') await advance(item.lead, 'CONTACTED', user._id);
  return item;
}

module.exports = {
  PEOPLE, availableProperty, ensureLead, create, list, get, pipeline, changeStage, advance, assign,
  adoptUnassigned, releaseAgent, addFollowUp, listFollowUps, completeFollowUp,
};
