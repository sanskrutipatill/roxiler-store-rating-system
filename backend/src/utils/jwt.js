const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function signAccessToken(user) {
  const payload = {
    sub: String(user.id),
    role: user.role,
    email: user.email,
  };
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};
