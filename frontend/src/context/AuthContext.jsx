// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);
const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
};

export const AuthProvider = ({ children }) => {
  // Initialize from localStorage for persistence
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  });

  // Helper function to get complete profile picture URL
  const getProfilePicUrl = (profilePic) => {
    if (!profilePic) return null;
    if (profilePic.startsWith('http')) return profilePic;
    return `http://localhost:8000/uploads/${profilePic}`;
  };

  // Process user data to ensure proper image URLs
  const processUserData = useCallback((userData) => {
    if (!userData) return userData;

    return {
      ...userData,
      profilePic: userData.profilePic ? getProfilePicUrl(userData.profilePic) : null,
      following: userData.following || [],
      followers: userData.followers || [],
      friends: userData.friends || [],
    };
  }, []);

  // Keep localStorage in sync with state
  useEffect(() => {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, [user]);

  // Hydrate user from backend when token exists
  useEffect(() => {
      const hydrate = async () => {
      if (!token) return;
      try {
        const response = await api.get('/user/me');
        if (response.data?.user) {
            const processedUser = processUserData(response.data.user);
            setUser(processedUser);
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(processedUser));
        }
      } catch (error) {
        console.error('Auth hydration error:', error);
        const status = error?.response?.status;
        if (status === 401) {
          toast.error('Session expired. Please log in again.');
          localStorage.removeItem(STORAGE_KEYS.TOKEN);
          localStorage.removeItem(STORAGE_KEYS.USER);
          setUser(null);
          setToken(null);
        }
      }
    };
    hydrate();
  }, [token, processUserData]);

  // Login and logout helpers
  const login = useCallback((newToken, newUser) => {
    setToken(newToken);
    const processedUser = processUserData(newUser);
    setUser(processedUser);
  }, [processUserData]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  }, []);

  // Allow partial updates (used by FollowButton)
  const updateUser = useCallback((updatedData) => {
    setUser((prev) => {
      const updatedUser = processUserData({
        ...prev,
        ...updatedData,
        following: updatedData.following || prev?.following || [],
        followers: updatedData.followers || prev?.followers || [],
        friends: updatedData.friends || prev?.friends || [],
      });
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
      return updatedUser;
    });
  }, [processUserData]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: !!token,
      login,
      logout,
      updateUser,
      getProfilePicUrl, // Export this helper
    }),
    [token, user, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const UseAuth = () => useContext(AuthContext);