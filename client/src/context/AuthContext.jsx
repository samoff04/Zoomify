import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginAPI, registerAPI, logoutAPI, getMeAPI } from '../api/auth.api.js';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('zoomify_token'));

  useEffect(() => {
    const token = localStorage.getItem('zoomify_token');
    if (token) {
      getMeAPI()
        .then(({ data }) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem('zoomify_token');
          localStorage.removeItem('zoomify_user');
        })
        .finally(() => setLoading(false));
    }
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await loginAPI(credentials);
    localStorage.setItem('zoomify_token', data.token);
    setUser(data.user);
    toast.success(`Welcome back, ${data.user.name}!`);
    return data;
  }, []);

  const register = useCallback(async (userData) => {
    const { data } = await registerAPI(userData);
    localStorage.setItem('zoomify_token', data.token);
    setUser(data.user);
    toast.success(`Welcome to Zoomify, ${data.user.name}!`);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAPI();
    } catch {
      localStorage.removeItem('zoomify_token');
    }
    localStorage.removeItem('zoomify_token');
    setUser(null);
    toast.success('Logged out successfully');
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('zoomify_token');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, clearSession, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};