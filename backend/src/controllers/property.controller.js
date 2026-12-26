const { handle } = require('../utils/http');
const properties = require('../services/property.service');

module.exports = {
  list: handle((req) => properties.list(req.user, req.query)),
  get: handle((req) => properties.get(req.user, req.params.id)),
  create: handle((req) => properties.create(req.user, req.body), 201),
  update: handle((req) => properties.update(req.user, req.params.id, req.body)),
  remove: handle((req) => properties.remove(req.user, req.params.id)),
  submit: handle((req) => properties.submit(req.user, req.params.id)),
  review: handle((req) => properties.review(req.user, req.params.id, req.body)),
  assignAgent: handle((req) => properties.assignAgent(req.params.id, req.body.agent)),
  addImages: handle((req) => properties.addImages(req.user, req.params.id, req.files), 201),
  removeImage: handle((req) => properties.removeImage(req.user, req.params.id, req.params.imageId)),
  setCover: handle((req) => properties.setCover(req.user, req.params.id, req.params.imageId)),
};
