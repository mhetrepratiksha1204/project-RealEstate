class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
  static badRequest(message, errors) { return new ApiError(400, message, errors); }
  static unauthorized(message = 'Please sign in to continue') { return new ApiError(401, message); }
  static forbidden(message = 'You do not have access to this action') { return new ApiError(403, message); }
  static notFound(what = 'Record') { return new ApiError(404, `${what} not found`); }
  static conflict(message) { return new ApiError(409, message); }
}
module.exports = ApiError;
