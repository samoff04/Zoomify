import api from './axios.js';

export const updateProfileAPI     = (data) => api.put('/users/profile', data);
export const updatePreferencesAPI = (data) => api.put('/users/preferences', data);
export const changePasswordAPI    = (data) => api.put('/users/password', data);
export const deleteAccountAPI     = (password) => api.delete('/users/me', { data: { password } });
