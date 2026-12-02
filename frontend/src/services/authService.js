import apiClient from './apiClient';

export const authService = {
  async login(credentials) {
    const { data } = await apiClient.post('/auth/login', credentials);
    return data.data;
  },

  async register(payload) {
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data;
  },

  async getMe() {
    const { data } = await apiClient.get('/auth/me');
    return data.data.user;
  },

  async changePassword(payload) {
    const { data } = await apiClient.patch('/auth/password', payload);
    return data;
  },
};
