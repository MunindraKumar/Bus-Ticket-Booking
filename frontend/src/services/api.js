import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updatePreferences: (data) => api.put('/auth/preferences', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
};

// Bus API
export const busAPI = {
  getBuses: (params) => api.get('/buses', { params }),
  getBusById: (id) => api.get(`/buses/${id}`),
  getAvailableSeats: (id) => api.get(`/buses/${id}/seats`),
  getRecommendations: (params) => api.get('/buses/recommendations', { params }),
  getFarePrediction: (params) => api.get('/buses/fare-prediction', { params }),
  getRouteOptimization: (params) => api.get('/buses/route-optimization', { params }),
  getSeatSuggestions: (id, params) => api.get(`/buses/${id}/seat-suggestions`, { params }),
  getPopularRoutes: () => api.get('/buses/popular-routes'),
  createBus: (data) => api.post('/buses', data),
  updateBus: (id, data) => api.put(`/buses/${id}`, data),
  deleteBus: (id) => api.delete(`/buses/${id}`),
};

// Booking API
export const bookingAPI = {
  createBooking: (data) => api.post('/bookings', data),
  getMyBookings: (params) => api.get('/bookings/my-bookings', { params }),
  getBookingById: (id) => api.get(`/bookings/${id}`),
  cancelBooking: (id, data) => api.put(`/bookings/${id}/cancel`, data),
  getBookingStats: () => api.get('/bookings/stats'),
  getAllBookings: (params) => api.get('/bookings/admin/all', { params }),
  confirmPayment: (id) => api.put(`/bookings/admin/${id}/confirm-payment`),
};

// Payment API
export const paymentAPI = {
  initializePayment: (data) => api.post('/payments/initialize', data),
  processStripe: (data) => api.post('/payments/stripe', data),
  verifyPaymentStatus: (transactionId) => api.get(`/payments/verify/${transactionId}`),
  getMyPayments: (params) => api.get('/payments/my-payments', { params }),
  initiateRefund: (id, data) => api.post(`/payments/${id}/refund`, data),
  getAllPayments: (params) => api.get('/payments/admin/all', { params }),
  getPaymentStats: (params) => api.get('/payments/admin/stats', { params }),
};

// AI API
export const aiAPI = {
  chat: (message, history = []) => api.post('/ai/chat', { message, history }),
  getRecommendations: (preferences) => api.post('/ai/recommendations', preferences),
  predictFares: (data) => api.post('/ai/fare-prediction', data),
  optimizeRoute: (data) => api.post('/ai/route-optimization', data),
  suggestSeats: (data) => api.post('/ai/seat-suggestions', data),
  cancellationAssistance: (data) => api.post('/ai/cancellation-assistance', data),
};

export default api;