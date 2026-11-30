const jwt = require('jsonwebtoken');
const env = require('../config/env');

const REFRESH_COOKIE = 'refreshToken';

const signAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpires,
  });

const signRefreshToken = (user) =>
  jwt.sign({ sub: user._id.toString(), tv: user.tokenVersion }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpires,
  });

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Issues a fresh access token (JSON body) and a rotated refresh token (httpOnly cookie).
const sendAuthResponse = (res, user, statusCode = 200) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
  res.status(statusCode).json({ success: true, user, accessToken });
};

module.exports = {
  REFRESH_COOKIE,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken,
  sendAuthResponse,
};
