const { Schema, model } = require('mongoose');

const Counter = model('Counter', new Schema({ _id: String, value: { type: Number, default: 0 } }));

/** Numbered references, unique under concurrent use: next('INV') -> INV-000001 */
Counter.next = async function next(prefix) {
  const { value } = await Counter.findOneAndUpdate({ _id: prefix }, { $inc: { value: 1 } }, { returnDocument: 'after', upsert: true });
  return `${prefix}-${String(value).padStart(6, '0')}`;
};
module.exports = Counter;
