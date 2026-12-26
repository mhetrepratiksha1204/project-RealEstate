const path = require('path');
const Document = require('../models/Document');
const Rental = require('../models/Rental');
const Property = require('../models/Property');
const { ROLES, DOCUMENT_TYPES } = require('../constants');
const ApiError = require('../utils/ApiError');
const files = require('../utils/files');
const { paginate, contains } = require('../utils/http');
const { PRIVATE_DIR } = require('../middlewares/upload.middleware');
const { scope, propertyScope } = require('./access');

const DETAILS = [{ path: 'uploadedBy', select: 'name' }, { path: 'property', select: 'title' }, { path: 'rental', select: 'reference' }];

const rentalIds = (user) => Rental.find(scope(user)).distinct('_id');
const propertyIds = (user) => (user.role.key === ROLES.BUYER ? [] : Property.find(propertyScope(user)).distinct('_id'));

/** Your own files, plus files shared on a rental or property you are part of. Admins see all. */
async function visibleTo(user) {
  if (user.role.key === ROLES.ADMIN) return {};
  const [rentals, properties] = await Promise.all([rentalIds(user), propertyIds(user)]);
  return { $or: [{ uploadedBy: user._id }, { shared: true, rental: { $in: rentals } }, { shared: true, property: { $in: properties } }] };
}

async function list(user, query) {
  const and = [await visibleTo(user)];
  if (DOCUMENT_TYPES.includes(query.type)) and.push({ type: query.type });
  if (query.rental) and.push({ rental: query.rental });
  if (query.q) and.push({ title: contains(query.q) });
  return paginate(Document, { $and: and }, { page: query.page, limit: query.limit, populate: DETAILS });
}

/** Records the user may attach a file to. */
async function targets(user) {
  const [rentals, properties] = await Promise.all([
    Rental.find(scope(user)).select('reference').sort('-createdAt').limit(100).populate('property', 'title'),
    user.role.key === ROLES.BUYER ? [] : Property.find(propertyScope(user)).select('title').sort('-createdAt').limit(100),
  ]);
  return { rentals, properties };
}

async function create(user, { title, type, rental, property, shared }, file) {
  if (rental && !(await Rental.exists({ _id: rental, ...scope(user) }))) throw ApiError.notFound('Rental');
  if (property && (user.role.key === ROLES.BUYER || !(await Property.exists({ _id: property, ...propertyScope(user) })))) throw ApiError.notFound('Property');
  if (shared && !rental && !property) throw ApiError.badRequest('Choose a rental or property to share this with');
  const document = await Document.create({
    title, type, rental, property, shared, uploadedBy: user._id, storedName: file.filename, mimeType: file.mimetype, size: file.size,
    // Multipart headers arrive as latin1; names are UTF-8.
    fileName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
  });
  return Document.findById(document._id).populate(DETAILS);
}

async function file(user, id) {
  const document = await Document.findOne({ $and: [{ _id: id }, await visibleTo(user)] }).select('+storedName');
  if (!document) throw ApiError.notFound('Document');
  if (!(await files.restore(PRIVATE_DIR, document.storedName))) throw ApiError.notFound('File');
  return { path: path.join(PRIVATE_DIR, document.storedName), name: document.fileName };
}

async function remove(user, id) {
  const document = await Document.findOneAndDelete({ _id: id, ...(user.role.key !== ROLES.ADMIN && { uploadedBy: user._id }) }).select('+storedName');
  if (!document) throw ApiError.notFound('Document');
  await files.remove(PRIVATE_DIR, document.storedName);
}

module.exports = { list, targets, create, file, remove };
