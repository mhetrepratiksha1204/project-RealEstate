const { ipKeyGenerator } = require('express-rate-limit');
const { clientIpHeader } = require('../config/env');

/** Identifies a visitor for rate limiting. ipKeyGenerator groups the many addresses one IPv6 user can have. */
module.exports = (req) => ipKeyGenerator((clientIpHeader && req.get(clientIpHeader)) || req.ip);
