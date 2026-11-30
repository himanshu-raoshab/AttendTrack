const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// Rejects malformed :id params with 400 before they reach a controller.
module.exports = (...params) => (req, _res, next) => {
  for (const p of params) {
    if (!mongoose.Types.ObjectId.isValid(req.params[p])) {
      return next(ApiError.badRequest(`Invalid ${p}: ${req.params[p]}`));
    }
  }
  return next();
};
