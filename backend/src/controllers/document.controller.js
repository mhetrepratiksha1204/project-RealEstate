const { handle } = require('../utils/http');
const documents = require('../services/document.service');

module.exports = {
  list: handle((req) => documents.list(req.user, req.query)),
  targets: handle((req) => documents.targets(req.user)),
  create: handle((req) => documents.create(req.user, req.body, req.file), 201),
  remove: handle((req) => documents.remove(req.user, req.params.id)),
  async download(req, res, next) {
    try {
      const file = await documents.file(req.user, req.params.id);
      res.set('Cache-Control', 'private, no-store');
      res.download(file.path, file.name, (err) => err && !res.headersSent && next(err));
    } catch (err) {
      next(err);
    }
  },
};
