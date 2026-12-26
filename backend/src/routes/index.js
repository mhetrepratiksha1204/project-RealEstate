const router = require('express').Router();
const authenticate = require('../middlewares/auth.middleware');
const can = require('../middlewares/role.middleware');
const validate = require('../middlewares/validation.middleware');
const { uploadImages, uploadDocument } = require('../middlewares/upload.middleware');
const { PERMISSIONS: P } = require('../constants');
const v = require('../validators');
const users = require('../controllers/user.controller');
const categories = require('../controllers/category.controller');
const properties = require('../controllers/property.controller');
const marketplace = require('../controllers/marketplace.controller');
const leads = require('../controllers/lead.controller');
const visits = require('../controllers/visit.controller');
const bookings = require('../controllers/booking.controller');
const rentals = require('../controllers/rental.controller');
const billing = require('../controllers/billing.controller');
const documents = require('../controllers/document.controller');
const insights = require('../controllers/insight.controller');
const account = require('../controllers/account.controller');

router.get('/health', (_req, res) => res.json({ success: true, data: 'ok' }));
router.use('/auth', require('./auth.routes'));

// Everything below needs a signed-in user.
router.use(authenticate);

router.get('/dashboard', account.dashboard);
router.get('/notifications', account.notifications);
router.patch('/notifications/read-all', account.markAllRead);
router.patch('/notifications/:id/read', validate(v.id), account.markRead);

router.get('/users', can(P.USERS_MANAGE), users.list);
router.post('/users', can(P.USERS_MANAGE), validate(v.createUser), users.create);
router.get('/users/:id', can(P.USERS_MANAGE), validate(v.id), users.get);
router.patch('/users/:id', can(P.USERS_MANAGE), validate(v.updateUser), users.update);
router.patch('/users/:id/status', can(P.USERS_MANAGE), validate(v.userStatus), users.setStatus);
router.get('/roles', can(P.ROLES_MANAGE), users.listRoles);
router.patch('/roles/:id', can(P.ROLES_MANAGE), validate(v.rolePermissions), users.setPermissions);

router.get('/categories', categories.list);
router.post('/categories', can(P.CATEGORIES_MANAGE), validate(v.category), categories.create);
router.patch('/categories/:id', can(P.CATEGORIES_MANAGE), validate([...v.id, ...v.category]), categories.update);
router.delete('/categories/:id', can(P.CATEGORIES_MANAGE), validate(v.id), categories.remove);

router.get('/properties', can(P.PROPERTIES_READ), properties.list);
router.post('/properties', can(P.PROPERTIES_WRITE), validate(v.property), properties.create);
router.get('/properties/:id', can(P.PROPERTIES_READ), validate(v.id), properties.get);
router.patch('/properties/:id', can(P.PROPERTIES_WRITE), validate([...v.id, ...v.property]), properties.update);
router.delete('/properties/:id', can(P.PROPERTIES_WRITE), validate(v.id), properties.remove);
router.post('/properties/:id/submit', can(P.PROPERTIES_WRITE), validate(v.id), properties.submit);
router.patch('/properties/:id/review', can(P.PROPERTIES_REVIEW), validate(v.propertyReview), properties.review);
router.patch('/properties/:id/agent', can(P.LEADS_ASSIGN), validate(v.assignAgent), properties.assignAgent);
router.post('/properties/:id/images', can(P.PROPERTIES_WRITE), validate(v.id), uploadImages, properties.addImages);
router.delete('/properties/:id/images/:imageId', can(P.PROPERTIES_WRITE), validate(v.imageId), properties.removeImage);
router.patch('/properties/:id/images/:imageId/cover', can(P.PROPERTIES_WRITE), validate(v.imageId), properties.setCover);

router.get('/marketplace', can(P.MARKETPLACE_BROWSE), marketplace.search);
router.get('/marketplace/filters', can(P.MARKETPLACE_BROWSE), marketplace.filters);
router.get('/marketplace/compare', can(P.MARKETPLACE_BROWSE), marketplace.compare);
router.get('/marketplace/:id', can(P.MARKETPLACE_BROWSE), validate(v.id), marketplace.detail);
router.get('/wishlist', can(P.WISHLIST_USE), marketplace.wishlist);
router.post('/wishlist/:propertyId', can(P.WISHLIST_USE), validate(v.propertyId), marketplace.addToWishlist);
router.delete('/wishlist/:propertyId', can(P.WISHLIST_USE), validate(v.propertyId), marketplace.removeFromWishlist);

router.get('/leads', can(P.LEADS_READ), leads.list);
router.post('/leads', can(P.LEADS_CREATE), validate(v.createLead), leads.create);
router.get('/leads/pipeline', can(P.LEADS_MANAGE), leads.pipeline);
router.get('/leads/:id', can(P.LEADS_READ), validate(v.id), leads.get);
router.patch('/leads/:id/stage', can(P.LEADS_MANAGE), validate(v.leadStage), leads.changeStage);
router.patch('/leads/:id/assign', can(P.LEADS_ASSIGN), validate(v.assignAgent), leads.assign);
router.get('/follow-ups', can(P.LEADS_MANAGE), leads.listFollowUps);
router.post('/follow-ups', can(P.LEADS_MANAGE), validate(v.followUp), leads.addFollowUp);
router.patch('/follow-ups/:id/complete', can(P.LEADS_MANAGE), validate(v.id), leads.completeFollowUp);

router.get('/site-visits', can(P.VISITS_READ), visits.list);
router.post('/site-visits', can(P.VISITS_REQUEST), validate(v.createVisit), visits.create);
// Buyers hold visits:request and may cancel; agents and admins hold visits:manage.
router.patch('/site-visits/:id/status', can(P.VISITS_MANAGE, P.VISITS_REQUEST), validate(v.visitStatus), visits.changeStatus);

router.get('/bookings', can(P.BOOKINGS_READ), bookings.list);
router.post('/bookings', can(P.BOOKINGS_REQUEST), validate(v.createBooking), bookings.create);
router.patch('/bookings/:id/review', can(P.BOOKINGS_REVIEW), validate(v.bookingReview), bookings.review);
router.patch('/bookings/:id/confirm', can(P.BOOKINGS_REVIEW), validate(v.id), bookings.confirm);
router.patch('/bookings/:id/cancel', can(P.BOOKINGS_REQUEST, P.BOOKINGS_REVIEW), validate(v.id), bookings.cancel);

router.get('/rentals', can(P.RENTALS_READ), rentals.list);
router.get('/rentals/summary', can(P.RENTALS_READ), rentals.summary);
router.get('/rentals/awaiting-agreement', can(P.RENTALS_MANAGE), rentals.awaiting);
router.post('/rentals', can(P.RENTALS_MANAGE), validate(v.createRental), rentals.create);
router.get('/rentals/:id', can(P.RENTALS_READ), validate(v.id), rentals.get);
router.patch('/rentals/:id/renew', can(P.RENTALS_MANAGE), validate(v.renewRental), rentals.renew);
router.patch('/rentals/:id/end', can(P.RENTALS_MANAGE), validate(v.endRental), rentals.end);
router.get('/tenants', can(P.RENTALS_MANAGE), rentals.listTenants);
router.patch('/tenants/:id', can(P.RENTALS_MANAGE), validate(v.updateTenant), rentals.updateTenant);

router.get('/maintenance', can(P.MAINTENANCE_READ), rentals.listMaintenance);
router.post('/maintenance', can(P.MAINTENANCE_REQUEST), validate(v.createMaintenance), rentals.requestMaintenance);
router.patch('/maintenance/:id', can(P.MAINTENANCE_MANAGE, P.MAINTENANCE_REQUEST), validate(v.updateMaintenance), rentals.updateMaintenance);

router.get('/invoices', can(P.PAYMENTS_READ), billing.listInvoices);
router.get('/invoices/:id', can(P.PAYMENTS_READ), validate(v.id), billing.getInvoice);
router.get('/payments', can(P.PAYMENTS_READ), billing.listPayments);
router.post('/payments', can(P.PAYMENTS_RECORD), validate(v.recordPayment), billing.recordPayment);
router.patch('/payments/:id/review', can(P.PAYMENTS_VERIFY), validate(v.reviewPayment), billing.reviewPayment);
router.get('/commissions', can(P.COMMISSIONS_READ), billing.listCommissions);
router.patch('/commissions/:id/pay', can(P.COMMISSIONS_MANAGE), validate(v.id), billing.payCommission);

router.get('/documents', can(P.DOCUMENTS_USE), documents.list);
router.get('/documents/targets', can(P.DOCUMENTS_USE), documents.targets);
router.post('/documents', can(P.DOCUMENTS_USE), uploadDocument, validate(v.createDocument), documents.create);
router.get('/documents/:id/file', can(P.DOCUMENTS_USE), validate(v.id), documents.download);
router.delete('/documents/:id', can(P.DOCUMENTS_USE), validate(v.id), documents.remove);

router.get('/reviews', can(P.REVIEWS_READ), insights.listReviews);
router.get('/reviews/eligible', can(P.REVIEWS_CREATE), insights.eligibleReviews);
router.post('/reviews', can(P.REVIEWS_CREATE), validate(v.createReview), insights.createReview);
router.patch('/reviews/:id', can(P.REVIEWS_MODERATE), validate(v.hideReview), insights.hideReview);
router.get('/reports', can(P.REPORTS_READ), insights.report);
router.post('/valuation', can(P.VALUATION_USE), validate(v.valuation), insights.valuation);

module.exports = router;
