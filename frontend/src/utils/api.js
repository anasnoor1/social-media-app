import axios from 'axios';
import { toast } from 'react-hot-toast';

const api = axios.create({
  baseURL: 'http://localhost:8000',
  // Do not set a global Content-Type so axios can infer multipart boundaries for FormData
  withCredentials: false
});

// Request interceptor to add auth token to requests
api.interceptors.request.use(
  (config) => {
    // Try to get token from both possible locations
    const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Handle 401 Unauthorized responses
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Mark this request as already retried to prevent infinite loops
      originalRequest._retry = true;
      
      // Don't handle login requests here
      if (originalRequest.url.includes('/auth/')) {
        return Promise.reject(error);
      }
      
      // Clear all auth data from all possible keys
      ['token', 'auth_token', 'user', 'auth_user'].forEach(key => {
        localStorage.removeItem(key);
      });
      
      // Show error message
      const errorMessage = error.response?.data?.message || 'Your session has expired. Please log in again.';
      toast.error(errorMessage);
      
      // If we're not on the login page, redirect there
      if (!window.location.pathname.includes('/login')) {
        // Store the current location to redirect back after login
        localStorage.setItem('redirectAfterLogin', window.location.pathname);
        window.location.href = '/login';
      }
    }
    
    // Handle other errors
    if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    }
    
    return Promise.reject(error.response?.data || error);
  }
);

export default api;
