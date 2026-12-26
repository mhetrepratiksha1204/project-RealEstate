const { handle } = require('../utils/http');
const visits = require('../services/visit.service');

module.exports = {
  list: handle((req) => visits.list(req.user, req.query)),
  create: handle((req) => visits.create(req.user, req.body), 201),
  changeStatus: handle((req) => visits.changeStatus(req.user, req.params.id, req.body)),
};
