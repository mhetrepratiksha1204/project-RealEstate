const { handle } = require('../utils/http');
const notifications = require('../services/notification.service');
const dashboard = require('../services/dashboard.service');

module.exports = {
  dashboard: handle((req) => dashboard.get(req.user)),
  notifications: handle((req) => notifications.list(req.user, req.query)),
  markRead: handle((req) => notifications.markRead(req.user, req.params.id)),
  markAllRead: handle((req) => notifications.markAllRead(req.user)),
};
