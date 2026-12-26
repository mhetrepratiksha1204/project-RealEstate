const { handle } = require('../utils/http');
const marketplace = require('../services/marketplace.service');

module.exports = {
  search: handle((req) => marketplace.search(req.query)),
  filters: handle(() => marketplace.filterOptions()),
  detail: handle((req) => marketplace.detail(req.user, req.params.id)),
  compare: handle((req) => marketplace.compare(req.query.ids)),
  wishlist: handle((req) => marketplace.wishlist(req.user)),
  addToWishlist: handle((req) => marketplace.addToWishlist(req.user, req.params.propertyId), 201),
  removeFromWishlist: handle((req) => marketplace.removeFromWishlist(req.user, req.params.propertyId)),
};
