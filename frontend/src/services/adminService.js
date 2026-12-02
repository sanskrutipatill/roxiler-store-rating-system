import apiClient from './apiClient';

export const adminService = {
  async getStats() {
    const { data } = await apiClient.get('/admin/stats');
    return data.data;
  },

  async listUsers(params) {
    const { data } = await apiClient.get('/admin/users', { params });
    return data.data;
  },

  async getUserDetails(userId) {
    const { data } = await apiClient.get(`/admin/users/${userId}`);
    return data.data.user;
  },

  async createUser(payload) {
    const { data } = await apiClient.post('/admin/users', payload);
    return data.data.user;
  },

  async deleteUser(userId) {
    const { data } = await apiClient.delete(`/admin/users/${userId}`);
    return data;
  },

  async listStores(params) {
    const { data } = await apiClient.get('/admin/stores', { params });
    return data.data;
  },

  async getStoreDetails(storeId) {
    const { data } = await apiClient.get(`/admin/stores/${storeId}`);
    return data.data.store;
  },

  async listStoreOwners() {
    const { data } = await apiClient.get('/admin/store-owners');
    return data.data.owners;
  },

  async createStore(payload) {
    const { data } = await apiClient.post('/admin/stores', payload);
    return data.data.store;
  },

  async deleteStore(storeId) {
    const { data } = await apiClient.delete(`/admin/stores/${storeId}`);
    return data;
  },
};
