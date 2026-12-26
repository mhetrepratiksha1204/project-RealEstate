const SiteVisit = require('../models/SiteVisit');
const { VISIT_STATUS, ROLES } = require('../constants');
const ApiError = require('../utils/ApiError');
const { paginate } = require('../utils/http');
const { scope } = require('./access');
const { notify, notifyAdmins } = require('./notification.service');
const leadService = require('./lead.service');

const OPEN = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'];

async function create(user, { property: propertyId, scheduledAt, buyerNote }) {
  const property = await leadService.availableProperty(propertyId);
  if (await SiteVisit.exists({ buyer: user._id, property: propertyId, status: { $in: OPEN } })) {
    throw ApiError.conflict('You already have a visit planned for this property');
  }
  const { lead } = await leadService.ensureLead(user, property, { message: buyerNote || 'Requested a site visit' });
  const visit = await SiteVisit.create({
    property: propertyId, lead: lead._id, buyer: user._id, owner: property.owner, agent: lead.agent, scheduledAt, buyerNote: buyerNote || '',
  });
  const note = { title: 'Site visit requested', message: `${user.name} wants to see ${property.title}`, link: 'site-visits', icon: 'fa-calendar-plus' };
  await (lead.agent ? notify(lead.agent, note) : notifyAdmins(note));
  return visit.populate(leadService.PEOPLE);
}

function list(user, query) {
  const filter = scope(user);
  if (VISIT_STATUS.includes(query.status)) filter.status = query.status;
  return paginate(SiteVisit, filter, { page: query.page, limit: query.limit, sort: '-scheduledAt', populate: leadService.PEOPLE });
}

const ALLOWED = {
  CONFIRMED: ['REQUESTED', 'RESCHEDULED'],
  RESCHEDULED: OPEN,
  COMPLETED: ['CONFIRMED', 'RESCHEDULED'],
  CANCELLED: OPEN,
};

async function changeStatus(user, id, { status, scheduledAt, agentNote }) {
  const isBuyer = user.role.key === ROLES.BUYER;
  if (isBuyer && status !== 'CANCELLED') throw ApiError.forbidden('Buyers can only cancel a visit');
  const visit = await SiteVisit.findOne({ _id: id, ...scope(user) });
  if (!visit) throw ApiError.notFound('Site visit');
  if (!ALLOWED[status].includes(visit.status)) throw ApiError.conflict(`A ${visit.status.toLowerCase()} visit cannot be marked ${status.toLowerCase()}`);
  if (status === 'COMPLETED' && visit.scheduledAt > new Date()) throw ApiError.badRequest('This visit has not happened yet');
  if (status === 'CONFIRMED' && visit.scheduledAt < new Date()) throw ApiError.badRequest('The requested time has passed. Reschedule it instead');

  visit.status = status;
  if (status === 'RESCHEDULED') visit.scheduledAt = scheduledAt;
  if (agentNote && !isBuyer) visit.agentNote = agentNote;
  await visit.save();
  if (['CONFIRMED', 'RESCHEDULED', 'COMPLETED'].includes(status)) await leadService.advance(visit.lead, 'SITE_VISIT', user._id);

  await visit.populate(leadService.PEOPLE);
  await notify(isBuyer ? visit.agent && visit.agent._id : visit.buyer._id, {
    title: `Site visit ${status.toLowerCase()}`, message: visit.property.title, link: 'site-visits', icon: 'fa-calendar-check',
  });
  return visit;
}

module.exports = { create, list, changeStatus };
