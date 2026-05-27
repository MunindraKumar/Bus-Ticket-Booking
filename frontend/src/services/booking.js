import api from './api.js';

export const searchBuses = async (source, destination, journeyDate) => {
  return api.get('/buses', {
    params: { source, destination, journeyDate },
  });
};

export const getBusDetails = async (busId) => api.get(`/buses/${busId}`);
export const getAvailableSeats = async (busId) => api.get(`/buses/${busId}/seats`);

export const createBooking = async ({ busId, seats, passengers, journey, specialRequests, boardingPoint, droppingPoint }) => {
  return api.post('/bookings', {
    busId,
    seats,
    passengers,
    journey,
    specialRequests,
    boardingPoint,
    droppingPoint,
  });
};

export const getBookingDetails = async (bookingId) => api.get(`/bookings/${bookingId}`);
export const cancelBooking = async (bookingId, reason) => api.put(`/bookings/${bookingId}/cancel`, { reason });

export const initializePayment = async (bookingId, paymentMethod) => {
  return api.post('/payments/initialize', { bookingId, paymentMethod });
};

export default {
  searchBuses,
  getBusDetails,
  getAvailableSeats,
  createBooking,
  getBookingDetails,
  cancelBooking,
  initializePayment,
};
