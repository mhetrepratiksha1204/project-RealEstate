const Property = require('../models/Property');
const PropertyImage = require('../models/PropertyImage');
const PropertyCategory = require('../models/PropertyCategory');
const Lead = require('../models/Lead');
const { BuyerProfile } = require('../models/profiles');
const { ROLES, APPROVAL_STATUS, AVAILABILITY, LISTING_TYPES } = require('../constants');
const ApiError = require('../utils/ApiError');
const { contains, paginate } = require('../utils/http');
const { removeFiles } = require('../middlewares/upload.middleware');
const { propertyScope } = require('./access');
const { notify, notifyAdmins } = require('./notification.service');
const userService = require('./user.service');
const leadService = require('./lead.service');

const MAX_IMAGES = 12;
const DETAILS = [
  { path: 'category', select: 'name icon isResidential' },
  { path: 'images' },
  { path: 'agent', select: 'name email phone' },
  { path: 'owner', select: 'name email phone' },
];

async function findScoped(user, id) {
  const property = await Property.findOne({ _id: id, ...propertyScope(user) });
  if (!property) throw ApiError.notFound('Property');
  return property;
}

const get = async (user, id) => (await findScoped(user, id)).populate(DETAILS);

async function list(user, query) {
  const and = [propertyScope(user)];
  if (APPROVAL_STATUS.includes(query.approvalStatus)) and.push({ approvalStatus: query.approvalStatus });
  if (AVAILABILITY.includes(query.availability)) and.push({ availability: query.availability });
  if (LISTING_TYPES.includes(query.listingType)) and.push({ listingType: query.listingType });
  if (query.category) and.push({ category: query.category });
  if (query.q) and.push({ $or: ['title', 'address.city', 'address.locality'].map((f) => ({ [f]: contains(query.q) })) });
  return paginate(Property, { $and: and }, { page: query.page, limit: query.limit, populate: DETAILS });
}

async function requireCategory(id) {
  if (!(await PropertyCategory.exists({ _id: id, isActive: true }))) throw ApiError.badRequest('Choose an active category');
}

async function create(user, data) {
  await requireCategory(data.category);
  const property = await Property.create({
    ...data,
    owner: user._id,
    ...(user.role.key === ROLES.AGENT && { agent: user._id }),
  });
  return property.populate(DETAILS);
}

const isStaff = (user) => user.role.key === ROLES.ADMIN;

/** What buyers saw was approved, so anyone but an admin changing it sends it back for review. */
async function requeueIfPublished(user, property) {
  if (property.approvalStatus !== 'APPROVED' || isStaff(user)) return;
  property.approvalStatus = 'PENDING';
  await notifyAdmins({ title: 'Edited listing needs review', message: property.title, link: `properties/${property.id}`, icon: 'fa-house-circle-check' });
}

async function update(user, id, data) {
  const property = await findScoped(user, id);
  if (property.availability !== 'AVAILABLE') throw ApiError.conflict('This property has an active booking and cannot be edited');
  if (String(property.category) !== data.category) await requireCategory(data.category);
  property.set(data);
  await requeueIfPublished(user, property);
  await property.save();
  return property.populate(DETAILS);
}

async function remove(user, id) {
  const property = await findScoped(user, id);
  if (await Lead.exists({ property: id })) throw ApiError.conflict('This property has enquiries, so its record must be kept');
  const images = await PropertyImage.find({ property: id });
  await property.deleteOne();
  await PropertyImage.deleteMany({ property: id });
  await BuyerProfile.updateMany({ wishlist: id }, { $pull: { wishlist: id } });
  await removeFiles(images.map((i) => i.url));
}

async function submit(user, id) {
  const property = await findScoped(user, id);
  if (!['DRAFT', 'REJECTED'].includes(property.approvalStatus)) throw ApiError.conflict('This listing has already been submitted');
  if (!(await PropertyImage.exists({ property: id }))) throw ApiError.badRequest('Add at least one photo before submitting');
  property.approvalStatus = 'PENDING';
  property.rejectionReason = '';
  await property.save();
  await notifyAdmins({ title: 'Listing awaiting approval', message: property.title, link: `properties/${id}`, icon: 'fa-house-circle-check' });
  return property.populate(DETAILS);
}

async function review(user, id, { decision, reason = '' }) {
  const approved = decision === 'APPROVED';
  const property = await Property.findOneAndUpdate(
    { _id: id, approvalStatus: 'PENDING' },
    { approvalStatus: decision, rejectionReason: approved ? '' : reason, reviewedBy: user._id, reviewedAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!property) throw ApiError.conflict('Only pending listings can be reviewed');
  await notify([property.owner, property.agent], {
    title: approved ? 'Listing approved' : 'Listing rejected',
    message: approved ? `${property.title} is now live` : `${property.title}: ${reason}`,
    link: `properties/${id}`,
    icon: approved ? 'fa-circle-check' : 'fa-circle-xmark',
  });
  return property.populate(DETAILS);
}

async function assignAgent(id, agentId) {
  const agent = await userService.activeAgent(agentId);
  const property = await Property.findByIdAndUpdate(id, { agent: agent._id }, { returnDocument: 'after' });
  if (!property) throw ApiError.notFound('Property');
  await leadService.adoptUnassigned(id, agent._id);
  await require('./rental.service').changeAgent({ property: property._id }, agent._id);
  await notify(agent._id, { title: 'Property assigned to you', message: property.title, link: `properties/${id}`, icon: 'fa-house-user' });
  return property.populate(DETAILS);
}

async function addImages(user, id, files) {
  const discard = () => removeFiles(files.map((f) => f.filename));
  let property;
  try {
    property = await findScoped(user, id);
    const existing = await PropertyImage.countDocuments({ property: id });
    if (existing + files.length > MAX_IMAGES) throw ApiError.badRequest(`A property can have up to ${MAX_IMAGES} photos`);
    await PropertyImage.insertMany(
      files.map((f, i) => ({ property: id, url: `/uploads/${f.filename}`, isCover: existing === 0 && i === 0, uploadedBy: user._id }))
    );
  } catch (err) {
    await discard();
    throw err;
  }
  await requeueIfPublished(user, property);
  await property.save();
  return property.populate(DETAILS);
}

async function findImage(id, imageId) {
  const image = await PropertyImage.findOne({ _id: imageId, property: id });
  if (!image) throw ApiError.notFound('Photo');
  return image;
}

async function removeImage(user, id, imageId) {
  const property = await findScoped(user, id);
  const image = await findImage(id, imageId);
  const count = await PropertyImage.countDocuments({ property: id });
  if (count === 1 && ['PENDING', 'APPROVED'].includes(property.approvalStatus)) {
    throw ApiError.badRequest('A submitted listing needs at least one photo');
  }
  await image.deleteOne();
  if (image.isCover) await PropertyImage.findOneAndUpdate({ property: id }, { isCover: true }, { sort: 'createdAt' });
  await removeFiles([image.url]);
  return property.populate(DETAILS);
}

async function setCover(user, id, imageId) {
  const property = await findScoped(user, id);
  await findImage(id, imageId);
  await PropertyImage.updateMany({ property: id, _id: { $ne: imageId } }, { isCover: false });
  await PropertyImage.updateOne({ _id: imageId }, { isCover: true });
  return property.populate(DETAILS);
}

module.exports = { DETAILS, get, list, create, update, remove, submit, review, assignAgent, addImages, removeImage, setCover };
