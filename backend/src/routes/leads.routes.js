const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const leads = require('../controllers/lead.controller');

router.get('/leads', can(P.LEADS_READ), leads.list);
router.post('/leads', can(P.LEADS_CREATE), validate(v.createLead), leads.create);
router.get('/leads/pipeline', can(P.LEADS_MANAGE), leads.pipeline);
router.get('/leads/:id', can(P.LEADS_READ), validate(v.id), leads.get);
router.patch('/leads/:id/stage', can(P.LEADS_MANAGE), validate(v.leadStage), leads.changeStage);
router.patch('/leads/:id/assign', can(P.LEADS_ASSIGN), validate(v.assignAgent), leads.assign);

router.get('/follow-ups', can(P.LEADS_MANAGE), leads.listFollowUps);
router.post('/follow-ups', can(P.LEADS_MANAGE), validate(v.followUp), leads.addFollowUp);
router.patch('/follow-ups/:id/complete', can(P.LEADS_MANAGE), validate(v.id), leads.completeFollowUp);

module.exports = router;
