import { OpenAI } from 'openai';
import config from '../config/env.js';
import Bus from '../models/Bus.js';

const openai = new OpenAI({
  apiKey: config.openaiKey,
});

export const getAIRecommendations = async (userPreferences) => {
  try {
    const prompt = `
      Based on the user preferences: ${JSON.stringify(userPreferences)},
      provide personalized bus travel recommendations including:
      1. Best bus types based on preference
      2. Optimal travel times
      3. Popular routes
      4. Money-saving tips
      Keep the response concise and helpful.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('AI recommendations error:', error.message);
    return null;
  }
};

export const predictFares = async (source, destination, passengers) => {
  try {
    const prompt = `
      Predict the fare for a bus journey with these details:
      - Source: ${source}
      - Destination: ${destination}
      - Number of passengers: ${passengers}
      
      Provide:
      1. Estimated base fare per person
      2. Total fare range based on bus type
      3. Potential discounts available
      4. Best time to book for savings
      
      Keep response concise with just the numbers and key info.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('Fare prediction error:', error.message);
    return null;
  }
};

export const optimizeRoute = async (source, destination) => {
  try {
    const prompt = `
      Optimize a bus route journey:
      - From: ${source}
      - To: ${destination}
      
      Suggest:
      1. Best stops along the way
      2. Estimated total duration
      3. Alternative routes
      4. Traffic considerations
      
      Keep it brief and practical.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('Route optimization error:', error.message);
    return null;
  }
};

export const suggestSeats = async (busType, passengerCount, preferences) => {
  try {
    const prompt = `
      Suggest optimal seats for bus passengers:
      - Bus type: ${busType}
      - Number of passengers: ${passengerCount}
      - Preferences: ${JSON.stringify(preferences)}
      
      Recommend:
      1. Seat numbers/locations
      2. Why these seats are good
      3. Seat comfort level
      4. Proximity to amenities
      
      Keep suggestions practical and clear.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('Seat suggestion error:', error.message);
    return null;
  }
};

export const handleCancellationAssistance = async (reason, bookingDetails) => {
  try {
    const prompt = `
      Handle a bus booking cancellation request:
      - Reason: ${reason}
      - Booking: ${JSON.stringify(bookingDetails)}
      
      Provide:
      1. Refund eligibility
      2. Expected refund amount
      3. Processing timeline
      4. Alternatives or rebooking suggestions
      
      Be empathetic and helpful.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 400,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('Cancellation assistance error:', error.message);
    return null;
  }
};

export const chatWithAssistant = async (userMessage, conversationHistory = []) => {
  try {
    const messages = [
      {
        role: 'system',
        content: `You are a helpful AI travel assistant for a bus booking system. You help users find buses, make bookings, track their trips, and handle refunds/cancellations. Be friendly, concise, and helpful.`,
      },
      ...conversationHistory,
      { role: 'user', content: userMessage },
    ];

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages,
      max_tokens: 500,
    });

    return {
      success: true,
      message: response.choices[0].message.content,
    };
  } catch (error) {
    console.error('Chat error:', error.message);
    return {
      success: false,
      message: 'Sorry, I encountered an error. Please try again.',
    };
  }
};

export default {
  getAIRecommendations,
  predictFares,
  optimizeRoute,
  suggestSeats,
  handleCancellationAssistance,
  chatWithAssistant,
};
