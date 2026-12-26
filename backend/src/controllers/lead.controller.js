const { handle } = require('../utils/http');
const leads = require('../services/lead.service');

module.exports = {
  list: handle((req) => leads.list(req.user, req.query)),
  get: handle((req) => leads.get(req.user, req.params.id)),
  create: handle((req) => leads.create(req.user, req.body), 201),
  pipeline: handle((req) => leads.pipeline(req.user)),
  changeStage: handle((req) => leads.changeStage(req.user, req.params.id, req.body)),
  assign: handle((req) => leads.assign(req.params.id, req.body.agent)),
  listFollowUps: handle((req) => leads.listFollowUps(req.user, req.query)),
  addFollowUp: handle((req) => leads.addFollowUp(req.user, req.body), 201),
  completeFollowUp: handle((req) => leads.completeFollowUp(req.user, req.params.id)),
};
