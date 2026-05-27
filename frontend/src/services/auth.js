import api from './api.js';

export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const register = async (firstName, lastName, email, password, phone) => {
  const response = await api.post('/auth/register', {
    firstName,
    lastName,
    email,
    password,
    phone,
  });
  return response.data;
};

export const getProfile = async () => api.get('/auth/me');
export const updateProfile = async (profileData) => api.put('/auth/profile', profileData);
export const updatePreferences = async (preferences) => api.put('/auth/preferences', preferences);
export const changePassword = async (data) => api.put('/auth/change-password', data);

export default { login, register, getProfile, updateProfile, updatePreferences, changePassword };
