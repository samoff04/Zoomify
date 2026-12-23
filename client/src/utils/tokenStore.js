const KEY = 'zoomify_token';

const read = (storage) => {
  try {
    return storage.getItem(KEY);
  } catch {
    return null;
  }
};

export const getToken = () => read(sessionStorage) || read(localStorage);

export const isRemembered = () => !read(sessionStorage) && !!read(localStorage);

export const setToken = (token, remember = false) => {
  clearToken();
  try {
    (remember ? localStorage : sessionStorage).setItem(KEY, token);
  } catch {
    // storage blocked, the session will not persist
  }
};

export const clearToken = () => {
  try { sessionStorage.removeItem(KEY); } catch { /* unavailable */ }
  try { localStorage.removeItem(KEY); } catch { /* unavailable */ }
  try { localStorage.removeItem('zoomify_user'); } catch { /* unavailable */ }
};
