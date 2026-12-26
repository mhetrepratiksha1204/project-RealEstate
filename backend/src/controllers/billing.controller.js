const { handle } = require('../utils/http');
const billing = require('../services/billing.service');

module.exports = {
  listInvoices: handle((req) => billing.listInvoices(req.user, req.query)),
  getInvoice: handle((req) => billing.getInvoice(req.user, req.params.id)),
  listPayments: handle((req) => billing.listPayments(req.user, req.query)),
  recordPayment: handle((req) => billing.recordPayment(req.user, req.body), 201),
  reviewPayment: handle((req) => billing.reviewPayment(req.user, req.params.id, req.body)),
  listCommissions: handle((req) => billing.listCommissions(req.user, req.query)),
  payCommission: handle((req) => billing.payCommission(req.params.id)),
};
