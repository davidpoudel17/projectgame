import { adminApi } from './api'
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const adminService = {
  async login(username, password) {
    const response = await axios.post(`${BASE_URL}/admin-panel/login/`, { username, password })
    return response.data
  },

  async logout() {
    try { await adminApi.post('/admin-panel/logout/') } catch {}
    localStorage.removeItem('admin_token')
  },

  async getDashboard() {
    const response = await adminApi.get('/admin-panel/dashboard/')
    return response.data
  },

  async getUsers(params = {}) {
    const response = await adminApi.get('/admin-panel/users/', { params })
    return response.data
  },

  async getUser(account_id) {
    const response = await adminApi.get(`/admin-panel/users/${account_id}/`)
    return response.data
  },

  async createUser(data) {
    const response = await adminApi.post('/admin-panel/users/create/', data)
    return response.data
  },

  async modifyCoins(account_id, amount, note = '') {
    const response = await adminApi.post(`/admin-panel/users/${account_id}/coins/`, { amount, note })
    return response.data
  },

  async toggleAccount(account_id) {
    const response = await adminApi.post(`/admin-panel/users/${account_id}/toggle/`)
    return response.data
  },

  async resetPassword(account_id, new_password = null) {
    const data = new_password ? { new_password } : {}
    const response = await adminApi.post(`/admin-panel/users/${account_id}/reset-password/`, data)
    return response.data
  },

  async getActivityLogs(params = {}) {
    const response = await adminApi.get('/admin-panel/logs/activity/', { params })
    return response.data
  },

  async getTransactions(params = {}) {
    const response = await adminApi.get('/admin-panel/logs/transactions/', { params })
    return response.data
  },

  async getAdminActionLogs() {
    const response = await adminApi.get('/admin-panel/logs/admin-actions/')
    return response.data
  },
}
