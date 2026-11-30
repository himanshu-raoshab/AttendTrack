const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtAccessSecret } = require('../config/env');

// Protected-route guard: requires a valid "Authorization: Bearer <accessToken>" header.
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized('Access token missing');

  const payload = jwt.verify(token, jwtAccessSecret); // JWT errors -> 401 in errorHandler
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('User no longer exists or is inactive');

  req.user = user;
  next();
});

// Role-based access control: authorize('admin'), authorize('teacher', 'admin'), ...
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) {
    return next(ApiError.forbidden(`Role '${req.user.role}' is not allowed to access this resource`));
  }
  return next();
};

module.exports = { protect, authorize };
