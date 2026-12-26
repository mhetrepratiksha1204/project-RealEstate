const { handle } = require('../utils/http');
const categories = require('../services/category.service');

module.exports = {
  list: handle((req) => categories.list(req.query)),
  create: handle((req) => categories.create(req.body), 201),
  update: handle((req) => categories.update(req.params.id, req.body)),
  remove: handle((req) => categories.remove(req.params.id)),
};
