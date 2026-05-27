import { validationResult } from 'express-validator';
import Bus from '../models/Bus.js';
import { getAIRecommendations, predictFares, optimizeRoute, suggestSeats } from '../services/aiService.js';

// @desc    Get all buses with filtering, sorting, and pagination
// @route   GET /api/buses
// @access  Public
export const getBuses = async (req, res, next) => {
  try {
    const {
      source,
      destination,
      journeyDate,
      busType,
      minPrice,
      maxPrice,
      amenities,
      sortBy = 'departureTime',
      sortOrder = 'asc',
      page = 1,
      limit = 10,
    } = req.query;

    // Build query
    const query = { isActive: true };

    if (source) {
      query.source = { $regex: source, $options: 'i' };
    }

    if (destination) {
      query.destination = { $regex: destination, $options: 'i' };
    }

    if (journeyDate) {
      const date = new Date(journeyDate);
      date.setHours(0, 0, 0, 0);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      query.journeyDate = { $gte: date, $lt: nextDay };
    }

    if (busType) {
      query.busType = busType;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (amenities) {
      const amenitiesArray = amenities.split(',');
      query.amenities = { $all: amenitiesArray };
    }

    // Sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Pagination
    const skip = (page - 1) * limit;

    const [buses, total] = await Promise.all([
      Bus.find(query)
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .select('-seats.bookedBy'),
      Bus.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: buses,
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

// @desc    Get single bus by ID
// @route   GET /api/buses/:id
// @access  Public
export const getBusById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const bus = await Bus.findById(id).select('-seats.bookedBy');

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    res.status(200).json({
      success: true,
      data: bus,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available seats for a bus
// @route   GET /api/buses/:id/seats
// @access  Public
export const getAvailableSeats = async (req, res, next) => {
  try {
    const { id } = req.params;

    const bus = await Bus.findById(id).select('seats totalSeats availableSeats busType');

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    const availableSeats = bus.seats.filter(seat => seat.status === 'available');

    res.status(200).json({
      success: true,
      data: {
        totalSeats: bus.totalSeats,
        availableSeats: bus.availableSeats,
        seats: availableSeats,
        busType: bus.busType,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new bus (Admin only)
// @route   POST /api/buses
// @access  Private/Admin
export const createBus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const busData = {
      ...req.body,
      seats: generateSeats(req.body.totalSeats || 42, req.body.price),
    };

    const bus = await Bus.create(busData);

    res.status(201).json({
      success: true,
      message: 'Bus created successfully',
      data: bus,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a bus (Admin only)
// @route   PUT /api/buses/:id
// @access  Private/Admin
export const updateBus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const bus = await Bus.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Bus updated successfully',
      data: bus,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a bus (Admin only)
// @route   DELETE /api/buses/:id
// @access  Private/Admin
export const deleteBus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const bus = await Bus.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Bus deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get AI-powered bus recommendations
// @route   GET /api/buses/recommendations
// @access  Public
export const getRecommendations = async (req, res, next) => {
  try {
    const { source, destination, preferences } = req.query;

    const userPreferences = {
      source,
      destination,
      ...JSON.parse(preferences || '{}'),
    };

    const recommendations = await getAIRecommendations(userPreferences);

    // Also get actual buses matching the route
    const query = {
      isActive: true,
      source: { $regex: source, $options: 'i' },
      destination: { $regex: destination, $options: 'i' },
    };

    const buses = await Bus.find(query)
      .sort({ rating: -1, price: 1 })
      .limit(5)
      .select('-seats.bookedBy');

    res.status(200).json({
      success: true,
      data: {
        aiRecommendations: recommendations,
        topBuses: buses,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get fare prediction
// @route   GET /api/buses/fare-prediction
// @access  Public
export const getFarePrediction = async (req, res, next) => {
  try {
    const { source, destination, passengers = 1 } = req.query;

    const prediction = await predictFares(source, destination, passengers);

    // Get actual fare range from database
    const query = {
      isActive: true,
      source: { $regex: source, $options: 'i' },
      destination: { $regex: destination, $options: 'i' },
    };

    const buses = await Bus.find(query).select('price busType');

    let minFare = Infinity;
    let maxFare = 0;

    buses.forEach(bus => {
      if (bus.price < minFare) minFare = bus.price;
      if (bus.price > maxFare) maxFare = bus.price;
    });

    if (minFare === Infinity) minFare = 0;

    res.status(200).json({
      success: true,
      data: {
        aiPrediction: prediction,
        actualRange: {
          min: minFare,
          max: maxFare,
          currency: 'INR',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get route optimization suggestions
// @route   GET /api/buses/route-optimization
// @access  Public
export const getRouteOptimization = async (req, res, next) => {
  try {
    const { source, destination } = req.query;

    const optimization = await optimizeRoute(source, destination);

    res.status(200).json({
      success: true,
      data: {
        suggestions: optimization,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get seat suggestions
// @route   GET /api/buses/:id/seat-suggestions
// @access  Public
export const getSeatSuggestions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { passengerCount, preferences } = req.query;

    const bus = await Bus.findById(id).select('busType seats');

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found',
      });
    }

    const parsedPreferences = JSON.parse(preferences || '{}');
    const suggestions = await suggestSeats(bus.busType, passengerCount, parsedPreferences);

    // Get available seats
    const availableSeats = bus.seats
      .filter(seat => seat.status === 'available')
      .slice(0, passengerCount);

    res.status(200).json({
      success: true,
      data: {
        aiSuggestions: suggestions,
        availableSeats: availableSeats,
        busType: bus.busType,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get popular routes
// @route   GET /api/buses/popular-routes
// @access  Public
export const getPopularRoutes = async (req, res, next) => {
  try {
    const routes = await Bus.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: {
            source: '$source',
            destination: '$destination',
          },
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.status(200).json({
      success: true,
      data: routes.map(route => ({
        source: route._id.source,
        destination: route._id.destination,
        frequency: route.count,
        avgPrice: Math.round(route.avgPrice),
        minPrice: route.minPrice,
        maxPrice: route.maxPrice,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to generate seat layout
function generateSeats(totalSeats, basePrice) {
  const seats = [];
  const rows = Math.ceil(totalSeats / 4);
  const seatLetters = ['A', 'B', 'C', 'D'];

  for (let row = 1; row <= rows; row++) {
    for (let i = 0; i < 4; i++) {
      const seatNumber = `${row}${seatLetters[i]}`;
      if (seats.length < totalSeats) {
        seats.push({
          seatNumber,
          status: 'available',
          price: basePrice,
          bookedBy: null,
        });
      }
    }
  }

  return seats;
}

export default {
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
};