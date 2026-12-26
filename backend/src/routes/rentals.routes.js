const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const rentals = require('../controllers/rental.controller');

router.get('/rentals', can(P.RENTALS_READ), rentals.list);
router.get('/rentals/summary', can(P.RENTALS_READ), rentals.summary);
router.get('/rentals/awaiting-agreement', can(P.RENTALS_MANAGE), rentals.awaiting);
router.post('/rentals', can(P.RENTALS_MANAGE), validate(v.createRental), rentals.create);
router.get('/rentals/:id', can(P.RENTALS_READ), validate(v.id), rentals.get);
router.patch('/rentals/:id/renew', can(P.RENTALS_MANAGE), validate(v.renewRental), rentals.renew);
router.patch('/rentals/:id/end', can(P.RENTALS_MANAGE), validate(v.endRental), rentals.end);

router.get('/tenants', can(P.RENTALS_MANAGE), rentals.listTenants);
router.patch('/tenants/:id', can(P.RENTALS_MANAGE), validate(v.updateTenant), rentals.updateTenant);

router.get('/maintenance', can(P.MAINTENANCE_READ), rentals.listMaintenance);
router.post('/maintenance', can(P.MAINTENANCE_REQUEST), validate(v.createMaintenance), rentals.requestMaintenance);
router.patch('/maintenance/:id', can(P.MAINTENANCE_MANAGE, P.MAINTENANCE_REQUEST), validate(v.updateMaintenance), rentals.updateMaintenance);

module.exports = router;
