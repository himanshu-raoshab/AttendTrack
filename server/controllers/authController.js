const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtRefreshSecret } = require('../config/env');
const { REFRESH_COOKIE, refreshCookieOptions, sendAuthResponse } = require('../utils/tokens');

const SELF_SIGNUP_ROLES = ['student', 'teacher'];

// POST /api/auth/register  (public)
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'student', rollNumber, department } = req.body;
  if (!SELF_SIGNUP_ROLES.includes(role)) {
    throw ApiError.forbidden('Only student or teacher accounts can self-register');
  }
  const user = await User.create({
    name,
    email,
    password,
    role,
    rollNumber: role === 'student' ? rollNumber : undefined,
    department,
  });
  sendAuthResponse(res, user, 201);
});

// POST /api/auth/login  (public)
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.badRequest('Email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password +tokenVersion');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated');
  sendAuthResponse(res, user);
});

// POST /api/auth/refresh  (refresh-token cookie, or { refreshToken } body for API clients)
exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized('Refresh token missing');

  const payload = jwt.verify(token, jwtRefreshSecret);
  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || !user.isActive || user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized('Refresh token revoked');
  }
  sendAuthResponse(res, user);
});

// POST /api/auth/logout  - clears the cookie and revokes all refresh tokens of the user.
exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, jwtRefreshSecret);
      await User.updateOne({ _id: payload.sub }, { $inc: { tokenVersion: 1 } });
    } catch {
      // already invalid / expired - nothing to revoke
    }
  }
  const { maxAge, ...clearOptions } = refreshCookieOptions;
  res.clearCookie(REFRESH_COOKIE, clearOptions);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me  (protected)
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
