import { body, param, query } from 'express-validator';

// User validators
export const validateRegister = [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').matches(/^\+?[\d\s-()]{10,}$/).withMessage('Valid phone number is required'),
];

export const validateLogin = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Bus validators
export const validateBusSearch = [
  query('source').optional().trim().notEmpty().withMessage('Source cannot be empty'),
  query('destination').optional().trim().notEmpty().withMessage('Destination cannot be empty'),
  query('journeyDate').optional().isISO8601().withMessage('Valid date is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
];

// Booking validators
export const validateBooking = [
  body('busId').isMongoId().withMessage('Valid bus ID is required'),
  body('seats').isArray({ min: 1 }).withMessage('At least one seat is required'),
  body('passengers').isArray({ min: 1 }).withMessage('At least one passenger is required'),
];

// Payment validators
export const validatePayment = [
  body('bookingId').isMongoId().withMessage('Valid booking ID is required'),
  body('paymentMethod').isIn(['credit_card', 'debit_card', 'upi', 'wallet', 'netbanking']).withMessage('Invalid payment method'),
];

// Generic ID validator
export const validateId = [
  param('id').isMongoId().withMessage('Valid ID is required'),
];

export default {
  validateRegister,
  validateLogin,
  validateBusSearch,
  validateBooking,
  validatePayment,
  validateId,
};