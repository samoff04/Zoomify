import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { loginAPI, registerAPI, googleLoginAPI, logoutAPI, getMeAPI } from '../api/auth.api.js';
import { getToken, setToken, clearToken, isRemembered } from '../utils/tokenStore.js';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(() => !!getToken());
  const lastActive = useRef(0);

  useEffect(() => {
    if (!getToken()) return;
    getMeAPI()
      .then(({ data }) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const startSession = useCallback((data, remember, message) => {
    setToken(data.token, remember);
    setUser(data.user);
    toast.success(message(data.user));
    return data;
  }, []);

  const login = useCallback(async ({ remember = false, ...credentials }) => {
    const { data } = await loginAPI({ ...credentials, remember });
    return startSession(data, remember, (u) => `Welcome back, ${u.name}!`);
  }, [startSession]);

  const register = useCallback(async ({ remember = false, ...details }) => {
    const { data } = await registerAPI({ ...details, remember });
    return startSession(data, remember, (u) => `Welcome to Zoomify, ${u.name}!`);
  }, [startSession]);

  const loginWithGoogle = useCallback(async (credential, remember = false) => {
    const { data } = await googleLoginAPI({ credential, remember });
    return startSession(data, remember, (u) => `Welcome, ${u.name}!`);
  }, [startSession]);

  const replaceToken = useCallback((token) => {
    setToken(token, isRemembered());
  }, []);

  const clearSession = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const logout = useCallback(async (message = 'Logged out successfully') => {
    try {
      await logoutAPI();
    } catch {
      toast.dismiss();
    }
    clearSession();
    toast.success(message);
  }, [clearSession]);

  useEffect(() => {
    if (!user) return undefined;
    const touch = () => { lastActive.current = Date.now(); };
    touch();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(() => {
      const inMeeting = window.location.pathname.startsWith('/meeting/');
      if (inMeeting) {
        lastActive.current = Date.now();
        return;
      }
      if (Date.now() - lastActive.current > IDLE_LIMIT_MS) {
        logout('You were signed out after 30 minutes of inactivity');
      }
    }, 30000);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, touch));
      clearInterval(timer);
    };
  }, [user, logout]);

  return (
    <AuthContext.Provider
      value={{
        user, setUser, loading, login, register, loginWithGoogle, logout,
        clearSession, replaceToken, isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
