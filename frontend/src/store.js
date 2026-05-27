import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from './services/api.js';

// UI Store for theme and interface state
export const useUIStore = create(
  persist(
    (set) => ({
      darkMode: false,
      aiChatOpen: false,
      sidebarOpen: false,
      loading: false,
      
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      toggleAIChat: () => set((state) => ({ aiChatOpen: !state.aiChatOpen })),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setLoading: (loading) => set({ loading }),
    }),
    {
      name: 'ui-storage',
    }
  )
);

// Auth Store for user session state
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      loginUser: async (email, password) => {
        const response = await authAPI.login({ email, password });
        const { token, user } = response.data;
        localStorage.setItem('token', token);
        set({ user, token, isAuthenticated: true });
        return user;
      },

      registerUser: async (firstName, lastName, email, password, phone) => {
        const response = await authAPI.register({ firstName, lastName, email, password, phone });
        const { token, user } = response.data;
        localStorage.setItem('token', token);
        set({ user, token, isAuthenticated: true });
        return user;
      },

      logoutUser: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      updateUser: (userData) => set((state) => ({ user: { ...state.user, ...userData } })),
    }),
    {
      name: 'auth-storage',
    }
  )
);

// Booking store for search and booking flow
export const useBookingStore = create(
  persist(
    (set) => ({
      searchParams: {
        source: '',
        destination: '',
        journeyDate: new Date().toISOString().split('T')[0],
      },
      selectedBus: null,
      selectedSeats: [],
      passengers: [],
      booking: null,
      
      setSearchParams: (params) => set((state) => ({ searchParams: { ...state.searchParams, ...params } })),
      setSelectedBus: (bus) => set({ selectedBus: bus }),
      setSelectedSeats: (seats) => set({ selectedSeats: seats }),
      addPassenger: (passenger) => set((state) => ({ passengers: [...state.passengers, passenger] })),
      setPassengers: (passengers) => set({ passengers }),
      setBooking: (booking) => set({ booking }),
      clearBooking: () => set({ selectedBus: null, selectedSeats: [], passengers: [], booking: null }),
    }),
    {
      name: 'booking-storage',
    }
  )
);

// Notification store for in-app notification state
export const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  
  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications],
    unreadCount: state.unreadCount + 1,
  })),
  
  markAsRead: (id) => set((state) => ({
    notifications: state.notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
    unreadCount: Math.max(0, state.unreadCount - 1),
  })),
  
  clearNotifications: () => set({ notifications: [], unreadCount: 0 }),
}));

export default {
  useUIStore,
  useAuthStore,
  useBookingStore,
  useNotificationStore,
};