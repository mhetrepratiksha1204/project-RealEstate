const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const visits = require('../controllers/visit.controller');

router.get('/site-visits', can(P.VISITS_READ), visits.list);
router.post('/site-visits', can(P.VISITS_REQUEST), validate(v.createVisit), visits.create);
// Buyers hold visits:request and may cancel; agents and admins hold visits:manage.
router.patch('/site-visits/:id/status', can(P.VISITS_MANAGE, P.VISITS_REQUEST), validate(v.visitStatus), visits.changeStatus);

module.exports = router;
