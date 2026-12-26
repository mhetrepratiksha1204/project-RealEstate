const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const users = require('../controllers/user.controller');

router.get('/users', can(P.USERS_MANAGE), users.list);
router.post('/users', can(P.USERS_MANAGE), validate(v.createUser), users.create);
router.get('/users/:id', can(P.USERS_MANAGE), validate(v.id), users.get);
router.patch('/users/:id', can(P.USERS_MANAGE), validate(v.updateUser), users.update);
router.patch('/users/:id/status', can(P.USERS_MANAGE), validate(v.userStatus), users.setStatus);

router.get('/roles', can(P.ROLES_MANAGE), users.listRoles);
router.patch('/roles/:id', can(P.ROLES_MANAGE), validate(v.rolePermissions), users.setPermissions);

module.exports = router;
