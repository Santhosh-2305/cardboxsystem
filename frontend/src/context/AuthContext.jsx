import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/api.service';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('cardbox_user');
    const token = localStorage.getItem('cardbox_token');
    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('cardbox_user');
        localStorage.removeItem('cardbox_token');
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback((userData, token) => {
    localStorage.setItem('cardbox_user', JSON.stringify(userData));
    localStorage.setItem('cardbox_token', token);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('cardbox_token');
    localStorage.removeItem('cardbox_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((userData) => {
    const merged = { ...user, ...userData };
    localStorage.setItem('cardbox_user', JSON.stringify(merged));
    setUser(merged);
  }, [user]);

  const value = {
    user,
    login,
    logout,
    updateUser,
    loading,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
