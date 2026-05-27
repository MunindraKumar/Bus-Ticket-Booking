import { validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import Booking from '../models/Booking.js';
import Bus from '../models/Bus.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import { handleCancellationAssistance } from '../services/aiService.js';
import { sendBookingConfirmationEmail, sendBookingCancellationEmail } from '../services/emailService.js';

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
export const createBooking = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const {
      busId,
      seats,
      passengers,
      journey,
      specialRequests,
      emergencyContact,
      boardingPoint,
      droppingPoint,
    } = req.body;

    // Check if bus exists
    const bus = await Bus.findById(busId);
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    // Check seat availability
    const requestedSeats = bus.seats.filter(s => seats.includes(s.seatNumber));
    const availableSeats = requestedSeats.filter(s => s.status === 'available');

    if (availableSeats.length !== seats.length) {
      return res.status(400).json({
        success: false,
        message: 'Some seats are no longer available',
      });
    }

    // Calculate fare
    const baseFare = availableSeats.reduce((sum, seat) => sum + seat.price, 0);
    const tax = baseFare * 0.18; // 18% GST
    const totalFare = baseFare + tax;

    // Create booking
    const booking = await Booking.create({
      bookingId: `BTS${Date.now()}${uuidv4().substring(0, 4).toUpperCase()}`,
      userId: req.user.id,
      busId,
      seats,
      passengers,
      journey,
      fare: {
        baseFare,
        tax,
        totalFare,
        currency: 'INR',
      },
      status: 'pending',
      paymentStatus: 'pending',
      specialRequests,
      emergencyContact,
      boardingPoint,
      droppingPoint,
    });

    // Update seat status in bus
    await Bus.findByIdAndUpdate(
      busId,
      {
        $set: {
          'seats.$[elem].status': 'booked',
          'seats.$[elem].bookedBy': req.user.id,
        },
        $inc: { availableSeats: -seats.length },
      },
      {
        arrayFilters: [{ 'elem.seatNumber': { $in: seats } }],
      }
    );

    // Add booking to user's history
    await User.findByIdAndUpdate(req.user.id, {
      $push: { bookingHistory: booking._id },
    });

    // Emit notification
    const io = req.app.get('io');
    if (io) {
      io.emit('notification', {
        userId: req.user.id,
        title: 'Booking created',
        message: `Your booking ${booking.bookingId} is created and pending payment.`,
        bookingId: booking._id,
      });
    }

    // Populate booking details
    const populatedBooking = await Booking.findById(booking._id)
      .populate('busId', 'busName busNumber operator busType amenities rating')
      .populate('userId', 'firstName lastName email phone');

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: populatedBooking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings for current user
// @route   GET /api/bookings/my-bookings
// @access  Private
export const getMyBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { userId: req.user.id };

    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('busId', 'busName busNumber operator source destination departureTime arrivalTime busType')
      .populate('payment', 'transactionId status amount');

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      data: bookings,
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

// @desc    Get single booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = {
      userId: req.user.id,
    };

    if (id && id.match(/^[0-9a-fA-F]{24}$/)) {
      query._id = id;
    } else {
      query.bookingId = id;
    }

    const booking = await Booking.findOne(query)
      .populate('busId', 'busName busNumber operator busType amenities rating departureTime arrivalTime source destination')
      .populate('userId', 'firstName lastName email phone')
      .populate('payment');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
export const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const booking = await Booking.findOne({
      _id: id,
      userId: req.user.id,
    })
      .populate('busId')
      .populate('userId', 'firstName lastName email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled',
      });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed booking',
      });
    }

    // Get AI assistance for cancellation
    const aiAssistance = await handleCancellationAssistance(reason, {
      bookingDate: booking.createdAt,
      journeyDate: booking.journey.departureDate,
      totalFare: booking.fare.totalFare,
      reason,
    });

    // Calculate refund amount (based on time before journey)
    const journeyDate = new Date(booking.journey.departureDate);
    const now = new Date();
    const hoursBefore = (journeyDate - now) / (1000 * 60 * 60);

    let refundPercentage = 0;
    if (hoursBefore >= 48) {
      refundPercentage = 0.9; // 90% refund
    } else if (hoursBefore >= 24) {
      refundPercentage = 0.7; // 70% refund
    } else if (hoursBefore >= 12) {
      refundPercentage = 0.5; // 50% refund
    } else if (hoursBefore >= 4) {
      refundPercentage = 0.25; // 25% refund
    }

    const refundAmount = Math.round(booking.fare.totalFare * refundPercentage);

    // Update booking status
    booking.status = 'cancelled';
    booking.cancelReason = reason;
    booking.cancellationDate = Date.now();
    booking.refundAmount = refundAmount;
    booking.refundStatus = 'pending';
    await booking.save();

    // Release seats back to available
    await Bus.findByIdAndUpdate(booking.busId._id, {
      $set: {
        'seats.$[elem].status': 'available',
        'seats.$[elem].bookedBy': null,
      },
      $inc: { availableSeats: booking.seats.length },
    }, {
      arrayFilters: [{ 'elem.seatNumber': { $in: booking.seats } }],
    });

    // Create notification
    await Notification.create({
      userId: req.user.id,
      title: 'Booking Cancelled',
      message: `Your booking ${booking.bookingId} has been cancelled. Refund of ₹${refundAmount} will be processed.`,
      type: 'cancellation',
      relatedBooking: booking._id,
      priority: 'high',
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('notification', {
        userId: req.user.id,
        title: 'Booking cancelled',
        message: `Your refund of ₹${refundAmount} is being processed.`,
        bookingId: booking._id,
      });
    }

    // Send cancellation email
    try {
      await sendBookingCancellationEmail(
        booking.userId.email,
        booking.bookingId,
        refundAmount,
        reason
      );
    } catch (emailError) {
      console.error('Failed to send cancellation email:', emailError.message);
    }

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking,
        refundAmount,
        refundPercentage: refundPercentage * 100,
        aiAssistance,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get booking statistics for user
// @route   GET /api/bookings/stats
// @access  Private
export const getBookingStats = async (req, res, next) => {
  try {
    const stats = await Booking.aggregate([
      { $match: { userId: req.user.id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalSpent: { $sum: '$fare.totalFare' },
        },
      },
    ]);

    const result = {
      total: 0,
      byStatus: {},
      totalSpent: 0,
    };

    stats.forEach(stat => {
      result.byStatus[stat._id] = stat.count;
      result.total += stat.count;
      result.totalSpent += stat.totalSpent;
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings/admin/all
// @access  Private/Admin
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, paymentStatus, startDate, endDate, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const bookings = await Booking.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('userId', 'firstName lastName email phone')
      .populate('busId', 'busName busNumber operator source destination')
      .populate('payment');

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      data: bookings,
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

// @desc    Confirm booking payment (Admin only)
// @route   PUT /api/bookings/:id/confirm-payment
// @access  Private/Admin
export const confirmPayment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findByIdAndUpdate(
      id,
      {
        status: 'confirmed',
        paymentStatus: 'completed',
      },
      { new: true }
    ).populate('userId', 'email firstName');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    // Create notification
    await Notification.create({
      userId: booking.userId._id,
      title: 'Booking Confirmed',
      message: `Your booking ${booking.bookingId} has been confirmed!`,
      type: 'booking',
      relatedBooking: booking._id,
      priority: 'high',
    });

    // Send confirmation email
    try {
      await sendBookingConfirmationEmail(
        booking.userId.email,
        `${booking.userId.firstName}`,
        booking
      );
    } catch (emailError) {
      console.error('Failed to send confirmation email:', emailError.message);
    }

    res.status(200).json({
      success: true,
      message: 'Payment confirmed and booking updated',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getBookingStats,
  getAllBookings,
  confirmPayment,
};