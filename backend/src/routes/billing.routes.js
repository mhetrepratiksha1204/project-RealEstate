const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const billing = require('../controllers/billing.controller');

router.get('/invoices', can(P.PAYMENTS_READ), billing.listInvoices);
router.get('/invoices/:id', can(P.PAYMENTS_READ), validate(v.id), billing.getInvoice);

router.get('/payments', can(P.PAYMENTS_READ), billing.listPayments);
router.post('/payments', can(P.PAYMENTS_RECORD), validate(v.recordPayment), billing.recordPayment);
router.patch('/payments/:id/review', can(P.PAYMENTS_VERIFY), validate(v.reviewPayment), billing.reviewPayment);

router.get('/commissions', can(P.COMMISSIONS_READ), billing.listCommissions);
router.patch('/commissions/:id/pay', can(P.COMMISSIONS_MANAGE), validate(v.id), billing.payCommission);

module.exports = router;
