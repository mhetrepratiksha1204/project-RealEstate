const { handle } = require('../utils/http');
const rentals = require('../services/rental.service');

module.exports = {
  summary: handle((req) => rentals.summary(req.user)),
  awaiting: handle((req) => rentals.awaitingAgreement(req.user)),
  list: handle((req) => rentals.list(req.user, req.query)),
  get: handle((req) => rentals.get(req.user, req.params.id)),
  create: handle((req) => rentals.create(req.user, req.body), 201),
  renew: handle((req) => rentals.renew(req.user, req.params.id, req.body)),
  end: handle((req) => rentals.end(req.user, req.params.id, req.body)),
  listTenants: handle((req) => rentals.listTenants(req.user, req.query)),
  updateTenant: handle((req) => rentals.updateTenant(req.user, req.params.id, req.body)),
  listMaintenance: handle((req) => rentals.listMaintenance(req.user, req.query)),
  requestMaintenance: handle((req) => rentals.requestMaintenance(req.user, req.body), 201),
  updateMaintenance: handle((req) => rentals.updateMaintenance(req.user, req.params.id, req.body)),
};
