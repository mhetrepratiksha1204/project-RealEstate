const { MulterError } = require('multer');
const ApiError = require('../utils/ApiError');

const notFound = (req, _res, next) => next(new ApiError(404, `No route for ${req.method} ${req.path}`));

function normalise(err) {
  if (err instanceof ApiError) return err;
  if (err instanceof MulterError) {
    return ApiError.badRequest(err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large' : 'Too many files. Upload up to 8 images at a time');
  }
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.badRequest(errors[0].message, errors);
  }
  if (err.name === 'CastError') return ApiError.badRequest(`Invalid value for ${err.path}`);
  if (err.code === 11000) return ApiError.conflict(`That ${Object.keys(err.keyPattern || {})[0] || 'value'} is already in use`);
  if (err.type === 'entity.parse.failed') return ApiError.badRequest('Request body is not valid JSON');
  return null;
}

// Express recognises error handlers by their four parameters.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  const known = normalise(err);
  if (!known) console.error(err);
  const { status, message, errors } = known || { status: 500, message: 'Something went wrong on our side. Please try again' };
  res.status(status).json({ success: false, message, errors });
};

module.exports = { notFound, errorHandler };
