const PropertyCategory = require('../models/PropertyCategory');
const Property = require('../models/Property');
const ApiError = require('../utils/ApiError');

async function list({ all }) {
  const [items, counts] = await Promise.all([
    PropertyCategory.find(all === 'true' ? {} : { isActive: true }).sort('name'),
    Property.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  return items.map((c) => ({ ...c.toJSON(), propertyCount: (counts.find((x) => x._id.equals(c._id)) || { count: 0 }).count }));
}

const create = (data) => PropertyCategory.create(data);

async function update(id, data) {
  const item = await PropertyCategory.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
  if (!item) throw ApiError.notFound('Category');
  return item;
}

async function remove(id) {
  if (await Property.exists({ category: id })) {
    throw ApiError.conflict('Properties still use this category. Deactivate it instead');
  }
  if (!(await PropertyCategory.findByIdAndDelete(id))) throw ApiError.notFound('Category');
}

module.exports = { list, create, update, remove };
