import express from 'express';
import { body } from 'express-validator';
import {
  initializePayment,
  processStripe,
  verifyPaymentStatus,
  getMyPayments,
  initiateRefund,
  getAllPayments,
  getPaymentStats,
} from '../controllers/paymentController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

// Protected routes (authenticated users)
router.use(protect);

router.post(
  '/initialize',
  [
    body('bookingId').isMongoId().withMessage('Valid booking ID is required'),
    body('paymentMethod').isIn(['credit_card', 'debit_card', 'upi', 'wallet', 'netbanking']).withMessage('Invalid payment method'),
  ],
  initializePayment
);

router.post(
  '/stripe',
  [
    body('paymentId').isMongoId().withMessage('Valid payment ID is required'),
    body('paymentMethodId').notEmpty().withMessage('Payment method ID is required'),
  ],
  processStripe
);

router.get('/verify/:transactionId', verifyPaymentStatus);
router.get('/my-payments', getMyPayments);

router.post(
  '/:id/refund',
  [
    body('reason').trim().notEmpty().withMessage('Refund reason is required'),
  ],
  initiateRefund
);

// Admin routes
router.use(restrictTo('admin'));

router.get('/admin/all', getAllPayments);
router.get('/admin/stats', getPaymentStats);

export default router;