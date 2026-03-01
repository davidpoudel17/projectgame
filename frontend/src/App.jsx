import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

import LoginPage from './pages/LoginPage'
import GameLobbyPage from './pages/GameLobbyPage'
import GamePage from './pages/GamePage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminLogsPage from './pages/AdminLogsPage'

function AppLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-arcade-bg">
      <div className="text-center">
        <div className="text-4xl font-arcade neon-text animate-pulse-neon mb-4">ARCADE</div>
        <div className="text-arcade-muted text-sm">LOADING...</div>
      </div>
    </div>
  )
}

export default function App() {
  const { isLoading } = useAuth()

  if (isLoading) return <AppLoader />

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected user routes */}
        <Route path="/" element={<ProtectedRoute><GameLobbyPage /></ProtectedRoute>} />
        <Route path="/game" element={<ProtectedRoute><GamePage /></ProtectedRoute>} />

        {/* Protected admin routes */}
        <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
        <Route path="/admin/logs" element={<AdminRoute><AdminLogsPage /></AdminRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
