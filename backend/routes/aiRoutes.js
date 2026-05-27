import express from 'express';
import { chatWithAssistant, getAIRecommendations, predictFares, optimizeRoute, suggestSeats, handleCancellationAssistance } from '../services/aiService.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/chat', protect, async (req, res) => {
  const { message, history } = req.body;
  const response = await chatWithAssistant(message, history);
  res.json(response);
});

router.post('/recommendations', protect, async (req, res) => {
  const { preferences } = req.body;
  const recommendations = await getAIRecommendations(preferences);
  res.json({ success: true, recommendations });
});

router.post('/fare-prediction', protect, async (req, res) => {
  const { source, destination, passengers } = req.body;
  const prediction = await predictFares(source, destination, passengers);
  res.json({ success: true, prediction });
});

router.post('/route-optimization', protect, async (req, res) => {
  const { source, destination } = req.body;
  const route = await optimizeRoute(source, destination);
  res.json({ success: true, route });
});

router.post('/seat-suggestions', protect, async (req, res) => {
  const { busType, passengerCount, preferences } = req.body;
  const suggestions = await suggestSeats(busType, passengerCount, preferences);
  res.json({ success: true, suggestions });
});

router.post('/cancellation-assistance', protect, async (req, res) => {
  const { reason, bookingDetails } = req.body;
  const assistance = await handleCancellationAssistance(reason, bookingDetails);
  res.json({ success: true, assistance });
});

export default router
