import api from './axios.js';

export const registerAPI       = (data) => api.post('/auth/register', data);
export const loginAPI          = (data) => api.post('/auth/login', data);
export const googleLoginAPI    = (data) => api.post('/auth/google', data);
export const logoutAPI         = ()     => api.post('/auth/logout');
export const logoutOthersAPI   = (data) => api.post('/auth/logout-others', data);
export const getMeAPI          = ()     => api.get('/auth/me');
export const getAuthConfigAPI  = ()     => api.get('/auth/config');
export const forgotPasswordAPI = (email) => api.post('/auth/forgot-password', { email });
export const resetPasswordAPI  = (token, password) => api.post(`/auth/reset-password/${token}`, { password });
