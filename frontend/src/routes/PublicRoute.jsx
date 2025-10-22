import React from 'react';
import { Navigate } from 'react-router-dom';
import { UseAuth } from '../context/AuthContext.jsx';

export default function PublicRoute({ children }) {
  const { isAuthenticated } = UseAuth();

  // If logged in, redirect away from public-only routes
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}
