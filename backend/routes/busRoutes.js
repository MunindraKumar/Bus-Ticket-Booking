import express from 'express';
import { body, query } from 'express-validator';
import {
  getBuses,
  getBusById,
  getAvailableSeats,
  createBus,
  updateBus,
  deleteBus,
  getRecommendations,
  getFarePrediction,
  getRouteOptimization,
  getSeatSuggestions,
  getPopularRoutes,
} from '../controllers/busController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/', getBuses);
router.get('/popular-routes', getPopularRoutes);
router.get('/recommendations', getRecommendations);
router.get('/fare-prediction', getFarePrediction);
router.get('/route-optimization', getRouteOptimization);
router.get('/:id/seats', getAvailableSeats);
router.get('/:id/seat-suggestions', getSeatSuggestions);
router.get('/:id', getBusById);

// Protected routes (Admin only)
router.use(protect, restrictTo('admin'));

router.post(
  '/',
  [
    body('busName').trim().notEmpty().withMessage('Bus name is required'),
    body('busNumber').trim().notEmpty().withMessage('Bus number is required'),
    body('operator').trim().notEmpty().withMessage('Operator name is required'),
    body('source').trim().notEmpty().withMessage('Source is required'),
    body('destination').trim().notEmpty().withMessage('Destination is required'),
    body('departureTime').notEmpty().withMessage('Departure time is required'),
    body('arrivalTime').notEmpty().withMessage('Arrival time is required'),
    body('distance').isNumeric().withMessage('Distance must be a number'),
    body('duration').notEmpty().withMessage('Duration is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('journeyDate').isISO8601().withMessage('Journey date must be a valid date'),
  ],
  createBus
);

router.put('/:id', updateBus);
router.delete('/:id', deleteBus);

export default router;