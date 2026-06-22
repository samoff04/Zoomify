import api from './axios.js';

export const createMeetingAPI  = (data)           => api.post('/meetings', data);
export const getMeetingAPI     = (roomId)          => api.get(`/meetings/${roomId}`);
export const getUserMeetingsAPI = ()               => api.get('/meetings');
export const endMeetingAPI     = (roomId)          => api.put(`/meetings/${roomId}/end`);
export const saveNotesAPI      = (roomId, notes)   => api.put(`/meetings/${roomId}/notes`, { notes });
export const getStatsAPI       = ()                => api.get('/users/stats');