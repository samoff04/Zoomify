import axios from 'axios';
import { getToken, clearToken } from '../utils/tokenStore.js';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

const PUBLIC_AUTH_CALLS = ['/auth/login', '/auth/register', '/auth/me', '/auth/google', '/auth/forgot-password', '/auth/reset-password'];

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthCall = PUBLIC_AUTH_CALLS.some((path) => url.includes(path));
    if (err.response?.status === 401 && !isAuthCall) {
      clearToken();
      const path = window.location.pathname;
      const publicPath = ['/', '/login', '/register', '/forgot-password'].includes(path)
        || path.startsWith('/join/') || path.startsWith('/reset-password/');
      if (!publicPath) window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
