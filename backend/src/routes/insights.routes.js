const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const insights = require('../controllers/insight.controller');

router.get('/reviews', can(P.REVIEWS_READ), insights.listReviews);
router.get('/reviews/eligible', can(P.REVIEWS_CREATE), insights.eligibleReviews);
router.post('/reviews', can(P.REVIEWS_CREATE), validate(v.createReview), insights.createReview);
router.patch('/reviews/:id', can(P.REVIEWS_MODERATE), validate(v.hideReview), insights.hideReview);

router.get('/reports', can(P.REPORTS_READ), insights.report);

router.post('/valuation', can(P.VALUATION_USE), validate(v.valuation), insights.valuation);

module.exports = router;
