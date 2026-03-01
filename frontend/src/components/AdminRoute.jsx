import React from 'react'
import { Navigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'

export default function AdminRoute({ children }) {
  const { isAdminAuthenticated, adminToken } = useAuthStore()
  const token = adminToken || localStorage.getItem('admin_token')

  if (!token) {
    return <Navigate to="/admin/login" replace />
  }

  return children
}
