const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const bookings = require('../controllers/booking.controller');

router.get('/bookings', can(P.BOOKINGS_READ), bookings.list);
router.post('/bookings', can(P.BOOKINGS_REQUEST), validate(v.createBooking), bookings.create);
router.patch('/bookings/:id/review', can(P.BOOKINGS_REVIEW), validate(v.bookingReview), bookings.review);
router.patch('/bookings/:id/confirm', can(P.BOOKINGS_REVIEW), validate(v.id), bookings.confirm);
router.patch('/bookings/:id/cancel', can(P.BOOKINGS_REQUEST, P.BOOKINGS_REVIEW), validate(v.id), bookings.cancel);

module.exports = router;
