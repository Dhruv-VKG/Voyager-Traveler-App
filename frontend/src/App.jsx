import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppShell from './components/layout/AppShell';
import ProtectedRoute from './components/layout/ProtectedRoute';

import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Dashboard from './pages/app/Dashboard';
import Booking from './pages/app/Booking';
import Claims from './pages/app/Claims';
import Currency from './pages/app/Currency';
import Baggage from './pages/app/Baggage';
import Complaints from './pages/app/Complaints';

import './styles/tokens.css';
import './styles/components.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected App Routes */}
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="booking" element={<Booking />} />
            <Route path="claims" element={<Claims />} />
            <Route path="currency" element={<Currency />} />
            <Route path="baggage" element={<Baggage />} />
            <Route path="complaints" element={<Complaints />} />
          </Route>

          {/* Redirect root to /app (or /login if not authed) */}
          <Route path="/" element={<Navigate to="/app" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
