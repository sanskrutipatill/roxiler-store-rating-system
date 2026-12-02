import axios from 'axios';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../utils/constants';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://roxiler-store-rating-system-eyy6.onrender.com/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error, fallbackMessage = 'Request failed') {
  const apiError = error?.response?.data?.error;
  if (apiError) {
    return {
      message: apiError.message || fallbackMessage,
      code: apiError.code || 'API_ERROR',
      details: apiError.details || null,
    };
  }
  if (error?.message === 'Network Error') {
    return {
      message: 'Unable to reach the server. Please check your connection.',
      code: 'NETWORK_ERROR',
      details: null,
    };
  }
  return {
    message: error?.message || fallbackMessage,
    code: 'UNKNOWN_ERROR',
    details: null,
  };
}

export default apiClient;
