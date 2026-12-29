const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const c = require('../controllers/auth.controller');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validation.middleware');
const v = require('../validators');
const clientIp = require('../utils/clientIp');

// Slows password guessing: only failed attempts count.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: clientIp,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes' },
});

router.post('/register', limiter, validate(v.register), c.register);
router.post('/login', limiter, validate(v.login), c.login);
router.post('/logout', authenticate, c.logout);
router.get('/me', authenticate, c.me);
router.patch('/me', authenticate, validate(v.updateMe), c.updateMe);
router.patch('/password', authenticate, limiter, validate(v.changePassword), c.changePassword);

module.exports = router;
