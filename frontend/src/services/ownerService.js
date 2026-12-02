import apiClient from './apiClient';

export const ownerService = {
  async getDashboard(params) {
    const { data } = await apiClient.get('/owner/dashboard', { params });
    return data.data;
  },
};
