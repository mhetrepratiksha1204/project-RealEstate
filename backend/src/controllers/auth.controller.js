const { handle } = require('../utils/http');
const auth = require('../services/auth.service');
const users = require('../services/user.service');

module.exports = {
  register: handle((req) => auth.register(req.body), 201),
  login: handle((req) => auth.login(req.body)),
  logout: handle((req) => auth.logout(req.user)),
  me: handle((req) => users.withProfile(req.user)),
  updateMe: handle((req) => users.update(req.user, req.body, { selfService: true })),
  changePassword: handle((req) => auth.changePassword(req.user, req.body)),
};
