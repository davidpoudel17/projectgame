import api from './api'

export const authService = {
  async login(account_id, password) {
    const response = await api.post('/auth/login/', { account_id, password })
    const { access, refresh, account_id: id, display_name, coin_balance, is_staff } = response.data
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
    return { access, refresh, user: { account_id: id, display_name, coin_balance, is_staff } }
  },

  async logout(refresh) {
    try {
      await api.post('/auth/logout/', { refresh })
    } catch {}
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  },

  async getProfile() {
    const response = await api.get('/auth/profile/')
    return response.data
  },

  async getBalance() {
    const response = await api.get('/auth/balance/')
    return response.data.coin_balance
  },

  async getTransactions() {
    const response = await api.get('/auth/transactions/')
    return response.data
  },
}
