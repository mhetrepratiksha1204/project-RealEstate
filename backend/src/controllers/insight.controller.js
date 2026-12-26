const { handle } = require('../utils/http');
const reviews = require('../services/review.service');
const reports = require('../services/report.service');
const valuation = require('../services/valuation.service');

module.exports = {
  listReviews: handle((req) => reviews.list(req.user, req.query)),
  eligibleReviews: handle((req) => reviews.eligible(req.user)),
  createReview: handle((req) => reviews.create(req.user, req.body), 201),
  hideReview: handle((req) => reviews.setHidden(req.params.id, req.body.hidden)),
  report: handle((req) => reports.get(req.user, req.query)),
  valuation: handle((req) => valuation.estimate(req.body)),
};
