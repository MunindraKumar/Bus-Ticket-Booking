import { validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import Payment from '../models/Payment.js';
import Booking from '../models/Booking.js';
import Notification from '../models/Notification.js';
import { processStripePayment, verifyPayment } from '../services/paymentService.js';
import { sendPaymentSuccessEmail, sendPaymentFailureEmail } from '../services/emailService.js';

// @desc    Initialize payment for a booking
// @route   POST /api/payments/initialize
// @access  Private
export const initializePayment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { bookingId, paymentMethod } = req.body;

    // Check if booking exists
    const booking = await Booking.findOne({
      _id: bookingId,
      userId: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.paymentStatus === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already paid',
      });
    }

    // Check if payment already exists
    const existingPayment = await Payment.findOne({ bookingId });
    if (existingPayment && existingPayment.status === 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Payment already initiated for this booking',
      });
    }

    // Create payment record
    const payment = await Payment.create({
      bookingId,
      userId: req.user.id,
      amount: booking.fare.totalFare,
      currency: booking.fare.currency,
      paymentMethod,
      transactionId: `TXN${Date.now()}${uuidv4().substring(0, 6).toUpperCase()}`,
      status: 'pending',
      attempts: 1,
    });

    // Update booking payment status
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: 'pending',
      payment: payment._id,
    });

    res.status(200).json({
      success: true,
      message: 'Payment initialized',
      data: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Process Stripe payment
// @route   POST /api/payments/stripe
// @access  Private
export const processStripe = async (req, res, next) => {
  try {
    const { paymentId, paymentMethodId } = req.body;

    const payment = await Payment.findById(paymentId).populate('bookingId');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not in pending state',
      });
    }

    // Process payment through Stripe
    const result = await processStripePayment({
      amount: payment.amount,
      currency: payment.currency.toLowerCase(),
      paymentMethodId,
      customerId: payment.userId.toString(),
      description: `Bus Ticket Booking - ${payment.bookingId?.bookingId || 'N/A'}`,
    });

    if (result.success) {
      // Update payment status
      payment.status = 'completed';
      payment.gatewayResponse = result.response;
      payment.transactionId = result.response.id;
      await payment.save();

      // Update booking status
      await Booking.findByIdAndUpdate(payment.bookingId._id, {
        status: 'confirmed',
        paymentStatus: 'completed',
        confirmationEmail: true,
      });

      // Create notification
      await Notification.create({
        userId: req.user.id,
        title: 'Payment Successful',
        message: `Your payment of ₹${payment.amount} for booking ${payment.bookingId?.bookingId} was successful!`,
        type: 'payment',
        relatedBooking: payment.bookingId._id,
        relatedPayment: payment._id,
        priority: 'high',
      });

      const io = req.app.get('io');
      if (io) {
        io.emit('notification', {
          userId: req.user.id,
          title: 'Payment completed',
          message: `Payment of ₹${payment.amount} for booking ${payment.bookingId?.bookingId} is confirmed.`,
          paymentId: payment._id,
        });
      }

      // Send success email
      try {
        await sendPaymentSuccessEmail(
          req.user.email,
          req.user.firstName || '',
          payment.bookingId?.bookingId,
          payment.amount
        );
      } catch (emailError) {
        console.error('Failed to send payment success email:', emailError.message);
      }

      res.status(200).json({
        success: true,
        message: 'Payment processed successfully',
        data: payment,
      });
    } else {
      // Handle payment failure
      payment.status = 'failed';
      payment.failureReason = result.error?.message || 'Payment failed';
      payment.attempts += 1;
      await payment.save();

      // Check if max attempts reached
      if (payment.attempts >= payment.maxAttempts) {
        await Booking.findByIdAndUpdate(payment.bookingId._id, {
          status: 'cancelled',
          paymentStatus: 'failed',
        });
      }

      try {
        await sendPaymentFailureEmail(
          req.user.email,
          req.user.firstName || '',
          payment.bookingId?.bookingId,
          payment.failureReason
        );
      } catch (emailError) {
        console.error('Failed to send payment failure email:', emailError.message);
      }

      res.status(400).json({
        success: false,
        message: 'Payment failed',
        error: result.error?.message || 'Payment could not be processed',
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Verify payment status
// @route   GET /api/payments/verify/:transactionId
// @access  Private
export const verifyPaymentStatus = async (req, res, next) => {
  try {
    const { transactionId } = req.params;

    const payment = await Payment.findOne({ transactionId })
      .populate('bookingId')
      .populate('userId', 'firstName lastName email');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Verify with payment gateway if needed
    if (payment.status === 'pending') {
      const verification = await verifyPayment(payment.transactionId);
      if (verification.status !== payment.status) {
        payment.status = verification.status;
        await payment.save();
      }
    }

    res.status(200).json({
      success: true,
      data: {
        transactionId: payment.transactionId,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        bookingId: payment.bookingId?.bookingId,
        updatedAt: payment.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get payment history for user
// @route   GET /api/payments/my-payments
// @access  Private
export const getMyPayments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { userId: req.user.id };

    if (status) {
      query.status = status;
    }

    const payments = await Payment.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('bookingId', 'bookingId journey');

    const total = await Payment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: payments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Initiate refund for a payment
// @route   POST /api/payments/:id/refund
// @access  Private
export const initiateRefund = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, amount } = req.body;

    const payment = await Payment.findOne({
      _id: id,
      userId: req.user.id,
    }).populate('bookingId');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (payment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only refund completed payments',
      });
    }

    if (payment.refund?.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Refund already processed',
      });
    }

    const refundAmount = amount || payment.amount;

    // Update payment with refund info
    payment.refund = {
      amount: refundAmount,
      status: 'pending',
      initiatedAt: Date.now(),
      reason,
    };
    await payment.save();

    // Update booking refund status
    if (payment.bookingId) {
      await Booking.findByIdAndUpdate(payment.bookingId._id, {
        refundStatus: 'pending',
        refundAmount,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Refund initiated',
      data: {
        refundAmount,
        estimatedDays: '5-7 business days',
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all payments (Admin only)
// @route   GET /api/payments/admin/all
// @access  Private/Admin
export const getAllPayments = async (req, res, next) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) query.status = status;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const payments = await Payment.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('userId', 'firstName lastName email')
      .populate('bookingId', 'bookingId');

    const total = await Payment.countDocuments(query);

    // Calculate totals
    const totals = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: payments,
      totals: totals.reduce((acc, t) => {
        acc[t._id] = { amount: t.totalAmount, count: t.count };
        return acc;
      }, {}),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get payment statistics (Admin only)
// @route   GET /api/payments/admin/stats
// @access  Private/Admin
export const getPaymentStats = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const daysAgo = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    const stats = await Payment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            status: '$status',
            method: '$paymentMethod',
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    const dailyStats = await Payment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
      { $sort: { '_id': 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        byStatusAndMethod: stats,
        dailyTrends: dailyStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default {
  initializePayment,
  processStripe,
  verifyPaymentStatus,
  getMyPayments,
  initiateRefund,
  getAllPayments,
  getPaymentStats,
};