const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { uploadDocument } = require('../middlewares/upload.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const documents = require('../controllers/document.controller');

router.get('/documents', can(P.DOCUMENTS_USE), documents.list);
router.get('/documents/targets', can(P.DOCUMENTS_USE), documents.targets);
router.post('/documents', can(P.DOCUMENTS_USE), uploadDocument, validate(v.createDocument), documents.create);
router.get('/documents/:id/file', can(P.DOCUMENTS_USE), validate(v.id), documents.download);
router.delete('/documents/:id', can(P.DOCUMENTS_USE), validate(v.id), documents.remove);

module.exports = router;
