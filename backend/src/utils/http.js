/** Wraps an async handler; whatever it returns is sent as `{ success, data }`. */
const handle = (fn, status = 200) => async (req, res, next) => {
  try {
    const result = await fn(req, res);
    if (result && result.items && result.meta) {
      return res.status(status).json({ success: true, data: result.items, meta: result.meta });
    }
    return res.status(status).json({ success: true, data: result === undefined ? null : result });
  } catch (err) {
    return next(err);
  }
};

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const contains = (text) => new RegExp(escapeRegex(text), 'i');

/** Runs a paged query. `populate` and `select` follow Mongoose's own formats. */
async function paginate(Model, filter, { page = 1, limit = 10, sort = '-createdAt', populate = [], select } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const query = Model.find(filter).sort(sort).skip((safePage - 1) * safeLimit).limit(safeLimit).populate(populate);
  if (select) query.select(select);
  const [items, total] = await Promise.all([query, Model.countDocuments(filter)]);
  return { items, meta: { page: safePage, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) || 1 } };
}

module.exports = { handle, contains, paginate };
