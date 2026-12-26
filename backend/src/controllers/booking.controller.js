const { handle } = require('../utils/http');
const bookings = require('../services/booking.service');

module.exports = {
  list: handle((req) => bookings.list(req.user, req.query)),
  create: handle((req) => bookings.create(req.user, req.body), 201),
  review: handle((req) => bookings.review(req.user, req.params.id, req.body)),
  confirm: handle((req) => bookings.confirm(req.user, req.params.id)),
  cancel: handle((req) => bookings.cancel(req.user, req.params.id)),
};
