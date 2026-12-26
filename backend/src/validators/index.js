const { body, param } = require('express-validator');
const C = require('../constants');

const text = (field, label, { min = 1, max = 200 } = {}) =>
  body(field).isString().withMessage(`${label} is required`).trim()
    .isLength({ min, max }).withMessage(min > 1 ? `${label} must be ${min} to ${max} characters` : `${label} is required (up to ${max} characters)`);
const optionalText = (field, label, max = 500) =>
  body(field).optional({ values: 'null' }).isString().trim().isLength({ max }).withMessage(`${label} can be up to ${max} characters`);
const oneOf = (field, label, values) => body(field).isIn(values).withMessage(`Choose a valid ${label}`);
const number = (field, label, { min = 0, max = 1e11 } = {}) =>
  body(field).isFloat({ min, max }).withMessage(`${label} must be a number of at least ${min}`).toFloat();
const phone = (field) =>
  body(field).optional({ values: 'null' }).trim().matches(/^$|^\+?[0-9 ]{10,15}$/).withMessage('Enter a valid phone number');
const password = (field) =>
  body(field).isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters')
    .matches(/(?=.*[A-Za-z])(?=.*\d)/).withMessage('Password needs at least one letter and one number');
const futureDate = (field, label, chain = body(field)) =>
  chain.isISO8601().withMessage(`Choose a valid ${label}`).bail().toDate()
    .custom((d) => d > new Date()).withMessage(`${label} must be in the future`);
const whole = (field, label, min, max) => body(field).isInt({ min, max }).withMessage(`${label} must be ${min} to ${max}`).toInt();
const pastOrFutureDate = (field, label) => body(field).isISO8601().withMessage(`Choose a valid ${label}`).bail().toDate();
const tenantFields = (prefix = '') => [
  whole(`${prefix}occupants`, 'Occupants', 1, 30).optional({ values: 'null' }),
  optionalText(`${prefix}occupation`, 'Occupation', 80),
  optionalText(`${prefix}emergencyName`, 'Emergency contact', 80),
  phone(`${prefix}emergencyPhone`),
];
const mongoId = (field, label) => body(field).isMongoId().withMessage(`Choose a valid ${label}`);
const id = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');

const profile = [
  optionalText('profile.preferredCity', 'City', 60),
  body('profile.budgetMax').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('Budget must be a positive number').toFloat(),
  optionalText('profile.companyName', 'Company name', 100),
  optionalText('profile.address', 'Address', 200),
  optionalText('profile.licenseNo', 'License number', 50),
  optionalText('profile.city', 'City', 60),
  body('profile.experienceYears').optional({ values: 'null' }).isInt({ min: 0, max: 60 }).withMessage('Experience must be 0 to 60 years').toInt(),
  body('profile.commissionRate').optional({ values: 'null' }).isFloat({ min: 0, max: 100 }).withMessage('Commission must be 0 to 100%').toFloat(),
];
const person = [text('name', 'Name', { min: 2, max: 80 }), phone('phone')];
const email = body('email').isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email address');

module.exports = {
  id: [id()],
  imageId: [id(), id('imageId')],
  propertyId: [id('propertyId')],

  register: [...person, email, password('password'), oneOf('role', 'account type', C.SELF_REGISTER_ROLES)],
  login: [email, body('password').isString().notEmpty().withMessage('Password is required')],
  updateMe: [...person, ...profile],
  changePassword: [body('currentPassword').isString().notEmpty().withMessage('Current password is required'), password('newPassword')],

  createUser: [...person, email, password('password'), oneOf('role', 'role', Object.values(C.ROLES)), ...profile],
  updateUser: [id(), ...person, ...profile],
  userStatus: [id(), body('isActive').isBoolean().withMessage('Status must be true or false').toBoolean()],
  rolePermissions: [
    id(),
    body('permissions').isArray().withMessage('Permissions must be a list'),
    body('permissions.*').isIn(Object.values(C.PERMISSIONS)).withMessage('Unknown permission'),
  ],

  category: [
    text('name', 'Name', { min: 2, max: 40 }),
    optionalText('description', 'Description', 200),
    body('icon').optional().matches(/^fa-[a-z-]+$/).withMessage('Choose a valid icon'),
    body('isResidential').optional().isBoolean().toBoolean(),
    body('isActive').optional().isBoolean().toBoolean(),
  ],

  property: [
    text('title', 'Title', { min: 10, max: 120 }),
    text('description', 'Description', { min: 30, max: 3000 }),
    mongoId('category', 'category'),
    oneOf('listingType', 'listing type', C.LISTING_TYPES),
    number('price', 'Price', { min: 1 }),
    number('areaSqft', 'Area', { min: 1, max: 1e7 }),
    body('bedrooms').optional().isInt({ min: 0, max: 50 }).withMessage('Bedrooms must be 0 to 50').toInt(),
    body('bathrooms').optional().isInt({ min: 0, max: 50 }).withMessage('Bathrooms must be 0 to 50').toInt(),
    body('furnishing').optional().isIn(C.FURNISHING).withMessage('Choose a valid furnishing'),
    text('address.line', 'Address'),
    text('address.locality', 'Locality', { max: 80 }),
    text('address.city', 'City', { max: 60 }),
    text('address.state', 'State', { max: 60 }),
    body('address.pincode').matches(/^[1-9][0-9]{5}$/).withMessage('PIN code must be 6 digits'),
    body('amenities').optional().isArray({ max: 30 }).withMessage('Choose up to 30 amenities'),
    body('amenities.*').isString().trim().isLength({ min: 1, max: 40 }).withMessage('Amenities can be up to 40 characters'),
    body('highlights').optional().isArray({ max: 10 }).withMessage('Add up to 10 highlights'),
    text('highlights.*.label', 'Highlight name', { max: 40 }),
    text('highlights.*.value', 'Highlight detail', { max: 80 }),
  ],
  propertyReview: [
    id(),
    oneOf('decision', 'decision', ['APPROVED', 'REJECTED']),
    body('reason').if(body('decision').equals('REJECTED')).isString().trim().isLength({ min: 5, max: 500 }).withMessage('Give a reason of at least 5 characters'),
  ],
  assignAgent: [id(), mongoId('agent', 'agent')],

  createLead: [mongoId('property', 'property'), text('message', 'Message', { min: 10, max: 1000 }), phone('phone')],
  leadStage: [
    id(),
    oneOf('stage', 'stage', C.LEAD_STAGES),
    body('lostReason').if(body('stage').equals('LOST')).isString().trim().isLength({ min: 3, max: 300 }).withMessage('Say why the lead was lost'),
  ],
  followUp: [
    mongoId('lead', 'lead'),
    oneOf('type', 'follow-up type', C.FOLLOW_UP_TYPES),
    text('notes', 'Notes', { min: 3, max: 1000 }),
    futureDate('dueAt', 'Reminder date').optional({ values: 'falsy' }),
  ],

  createRental: [
    mongoId('booking', 'booking'),
    pastOrFutureDate('startDate', 'start date'),
    whole('termMonths', 'Term', 1, 120),
    number('monthlyRent', 'Monthly rent', { min: 1 }),
    optionalText('terms', 'Terms', 2000),
    ...tenantFields('tenant.'),
  ],
  renewRental: [id(), whole('months', 'Extra months', 1, 60), number('monthlyRent', 'Monthly rent', { min: 1 })],
  endRental: [id(), text('reason', 'Reason', { min: 5, max: 300 })],
  updateTenant: [id(), ...tenantFields()],
  createMaintenance: [
    mongoId('rental', 'rental'), text('title', 'Title', { min: 5, max: 100 }), text('description', 'Description', { min: 10, max: 1000 }),
    oneOf('category', 'category', C.MAINTENANCE_CATEGORIES), oneOf('priority', 'priority', C.PRIORITIES),
  ],
  updateMaintenance: [id(), oneOf('status', 'status', ['IN_PROGRESS', 'RESOLVED', 'CANCELLED']), optionalText('note', 'Note')],

  recordPayment: [
    mongoId('invoice', 'invoice'), oneOf('method', 'payment method', C.PAYMENT_METHODS), optionalText('transactionRef', 'Transaction reference', 60),
    pastOrFutureDate('paidOn', 'payment date').custom((d) => d <= new Date(Date.now() + 24 * 3600e3)).withMessage('Payment date cannot be in the future'),
  ],
  reviewPayment: [
    id(),
    oneOf('decision', 'decision', ['VERIFIED', 'REJECTED']),
    body('reason').if(body('decision').equals('REJECTED')).isString().trim().isLength({ min: 5, max: 300 }).withMessage('Give a reason of at least 5 characters'),
  ],

  createDocument: [
    text('title', 'Title', { min: 3, max: 100 }), oneOf('type', 'document type', C.DOCUMENT_TYPES),
    mongoId('rental', 'rental').optional({ values: 'falsy' }), mongoId('property', 'property').optional({ values: 'falsy' }),
    body('shared').optional().isBoolean().toBoolean(),
  ],
  createReview: [
    mongoId('property', 'property'), whole('rating', 'Rating', 1, 5), whole('agentRating', 'Agent rating', 1, 5).optional({ values: 'null' }),
    text('comment', 'Review', { min: 10, max: 1000 }),
  ],
  hideReview: [id(), body('hidden').isBoolean().toBoolean()],
  valuation: [
    mongoId('category', 'category'), text('city', 'City', { max: 60 }), oneOf('listingType', 'listing type', C.LISTING_TYPES),
    number('areaSqft', 'Area', { min: 1, max: 1e7 }), whole('bedrooms', 'Bedrooms', 0, 50).optional({ values: 'null' }),
  ],

  createVisit: [mongoId('property', 'property'), futureDate('scheduledAt', 'Visit time'), optionalText('buyerNote', 'Note')],
  visitStatus: [
    id(),
    oneOf('status', 'status', ['CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED']),
    futureDate('scheduledAt', 'New visit time', body('scheduledAt').if(body('status').equals('RESCHEDULED'))),
    optionalText('agentNote', 'Note'),
  ],

  createBooking: [
    mongoId('property', 'property'),
    number('offerAmount', 'Offer amount', { min: 1 }),
    futureDate('moveInDate', 'Move-in date').optional({ values: 'falsy' }),
    optionalText('note', 'Note'),
  ],
  bookingReview: [
    id(),
    number('bookingAmount', 'Booking amount', { min: 1 }).optional(),
    oneOf('decision', 'decision', ['APPROVED', 'REJECTED']),
    body('reason').if(body('decision').equals('REJECTED')).isString().trim().isLength({ min: 5, max: 500 }).withMessage('Give a reason of at least 5 characters'),
  ],
};
