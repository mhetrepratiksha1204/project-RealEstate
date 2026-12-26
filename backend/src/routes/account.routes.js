const router = require('express').Router();
const validate = require('../middlewares/validation.middleware');
const v = require('../validators');
const account = require('../controllers/account.controller');

router.get('/dashboard', account.dashboard);

router.get('/notifications', account.notifications);
router.patch('/notifications/read-all', account.markAllRead);
router.patch('/notifications/:id/read', validate(v.id), account.markRead);

module.exports = router;
