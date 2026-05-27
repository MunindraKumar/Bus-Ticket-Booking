import jwt from 'jsonwebtoken';
import config from '../config/env.js';

// Generate JWT token
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpire,
  });
};

// Verify JWT token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (error) {
    return null;
  }
};

// Generate email verification token
export const generateEmailToken = (email) => {
  return jwt.sign({ email }, config.jwtSecret, {
    expiresIn: '24h',
  });
};

// Generate password reset token
export const generateResetToken = (userId) => {
  return jwt.sign({ id: userId, type: 'reset' }, config.jwtSecret, {
    expiresIn: '1h',
  });
};

export default {
  generateToken,
  verifyToken,
  generateEmailToken,
  generateResetToken,
};