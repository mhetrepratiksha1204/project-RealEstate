const router = require('express').Router();
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const marketplace = require('../controllers/marketplace.controller');

router.get('/marketplace', can(P.MARKETPLACE_BROWSE), marketplace.search);
router.get('/marketplace/filters', can(P.MARKETPLACE_BROWSE), marketplace.filters);
router.get('/marketplace/compare', can(P.MARKETPLACE_BROWSE), marketplace.compare);
router.get('/marketplace/:id', can(P.MARKETPLACE_BROWSE), validate(v.id), marketplace.detail);

router.get('/wishlist', can(P.WISHLIST_USE), marketplace.wishlist);
router.post('/wishlist/:propertyId', can(P.WISHLIST_USE), validate(v.propertyId), marketplace.addToWishlist);
router.delete('/wishlist/:propertyId', can(P.WISHLIST_USE), validate(v.propertyId), marketplace.removeFromWishlist);

module.exports = router;
