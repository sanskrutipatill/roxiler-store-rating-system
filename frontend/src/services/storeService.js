import apiClient from './apiClient';

export const storeService = {
  async listStores(params) {
    const { data } = await apiClient.get('/stores', { params });
    return data.data;
  },

  async submitRating(storeId, rating) {
    const { data } = await apiClient.post(`/stores/${storeId}/ratings`, {
      rating,
    });
    return data.data.store;
  },

  async updateRating(storeId, rating) {
    const { data } = await apiClient.put(`/stores/${storeId}/ratings`, {
      rating,
    });
    return data.data.store;
  },
};
