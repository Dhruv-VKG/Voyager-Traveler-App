import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('voyager_token'));
  const [loading, setLoading] = useState(true);

  const authAxios = axios.create({
    baseURL: API_BASE,
  });

  // Add token to every request
  authAxios.interceptors.request.use((config) => {
    const currentToken = localStorage.getItem('voyager_token');
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`;
    }
    return config;
  });

  useEffect(() => {
    const loadUser = async () => {
      if (token) {
        try {
          const res = await authAxios.get('/users/me');
          setUser(res.data);
        } catch (e) {
          console.error('Failed to load user', e);
          logout();
        }
      }
      setLoading(false);
    };
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await axios.post(`${API_BASE}/auth/login`, { email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('voyager_token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const signup = async (formData) => {
    const res = await axios.post(`${API_BASE}/auth/signup`, formData);
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('voyager_token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('voyager_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, authAxios }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
