const router = require('express').Router();
const { connection } = require('mongoose');
const authenticate = require('../middlewares/auth.middleware');

// Hosts poll this, and stop sending traffic while the database is unreachable.
router.get('/health', (_req, res) => {
  const healthy = connection.readyState === 1;
  res.status(healthy ? 200 : 503).json({ success: healthy, data: healthy ? 'ok' : 'database unavailable' });
});
router.use('/auth', require('./auth.routes'));

// Everything below needs a signed-in user. Each route then checks one permission.
router.use(authenticate);
router.use(require('./account.routes'));
router.use(require('./users.routes'));
router.use(require('./categories.routes'));
router.use(require('./properties.routes'));
router.use(require('./marketplace.routes'));
router.use(require('./leads.routes'));
router.use(require('./visits.routes'));
router.use(require('./bookings.routes'));
router.use(require('./rentals.routes'));
router.use(require('./billing.routes'));
router.use(require('./documents.routes'));
router.use(require('./insights.routes'));

module.exports = router;
