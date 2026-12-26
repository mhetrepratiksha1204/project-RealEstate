const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const categories = require('../controllers/category.controller');

router.get('/categories', categories.list);
router.post('/categories', can(P.CATEGORIES_MANAGE), validate(v.category), categories.create);
router.patch('/categories/:id', can(P.CATEGORIES_MANAGE), validate([...v.id, ...v.category]), categories.update);
router.delete('/categories/:id', can(P.CATEGORIES_MANAGE), validate(v.id), categories.remove);

module.exports = router;
