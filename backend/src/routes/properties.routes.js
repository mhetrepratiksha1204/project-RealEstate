const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { uploadImages } = require('../middlewares/upload.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const properties = require('../controllers/property.controller');

router.get('/properties', can(P.PROPERTIES_READ), properties.list);
router.post('/properties', can(P.PROPERTIES_WRITE), validate(v.property), properties.create);
router.get('/properties/:id', can(P.PROPERTIES_READ), validate(v.id), properties.get);
router.patch('/properties/:id', can(P.PROPERTIES_WRITE), validate([...v.id, ...v.property]), properties.update);
router.delete('/properties/:id', can(P.PROPERTIES_WRITE), validate(v.id), properties.remove);
router.post('/properties/:id/submit', can(P.PROPERTIES_WRITE), validate(v.id), properties.submit);
router.patch('/properties/:id/review', can(P.PROPERTIES_REVIEW), validate(v.propertyReview), properties.review);
router.patch('/properties/:id/agent', can(P.LEADS_ASSIGN), validate(v.assignAgent), properties.assignAgent);
router.post('/properties/:id/images', can(P.PROPERTIES_WRITE), validate(v.id), uploadImages, properties.addImages);
router.delete('/properties/:id/images/:imageId', can(P.PROPERTIES_WRITE), validate(v.imageId), properties.removeImage);
router.patch('/properties/:id/images/:imageId/cover', can(P.PROPERTIES_WRITE), validate(v.imageId), properties.setCover);

module.exports = router;
