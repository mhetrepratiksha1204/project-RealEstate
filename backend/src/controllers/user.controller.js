const { handle } = require('../utils/http');
const users = require('../services/user.service');
const { PERMISSIONS } = require('../constants');

module.exports = {
  list: handle((req) => users.list(req.query)),
  get: handle(async (req) => users.withProfile(await users.find(req.params.id))),
  create: handle((req) => users.create(req.body), 201),
  update: handle(async (req) => users.update(await users.find(req.params.id), req.body)),
  setStatus: handle((req) => users.setStatus(req.user, req.params.id, req.body.isActive)),
  listRoles: handle(async () => ({ roles: await users.listRoles(), permissions: Object.values(PERMISSIONS) })),
  setPermissions: handle((req) => users.setPermissions(req.params.id, req.body.permissions)),
};
