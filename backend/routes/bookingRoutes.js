import express from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getBookingStats,
  getAllBookings,
  confirmPayment,
} from '../controllers/bookingController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protected routes (authenticated users)
router.use(protect);

// User routes
router.post(
  '/',
  [
    body('busId').isMongoId().withMessage('Valid bus ID is required'),
    body('seats').isArray({ min: 1 }).withMessage('At least one seat is required'),
    body('passengers').isArray({ min: 1 }).withMessage('At least one passenger is required'),
    body('passengers.*.name').trim().notEmpty().withMessage('Passenger name is required'),
    body('passengers.*.email').isEmail().withMessage('Valid passenger email is required'),
    body('passengers.*.phone').matches(/^\+?[\d\s-()]{10,}$/).withMessage('Valid passenger phone is required'),
    body('passengers.*.age').isInt({ min: 0, max: 120 }).withMessage('Valid passenger age is required'),
    body('journey.departureDate').isISO8601().withMessage('Valid departure date is required'),
  ],
  createBooking
);

router.get('/my-bookings', getMyBookings);
router.get('/stats', getBookingStats);

// Admin routes
router.use(restrictTo('admin'));
router.get('/admin/all', getAllBookings);
router.put('/admin/:id/confirm-payment', confirmPayment);

// User routes
router.use((req, res, next) => {
  if (req.originalUrl.startsWith('/admin')) {
    return next();
  }
  req.isUserRoute = true;
  next();
});

router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);

export default router;