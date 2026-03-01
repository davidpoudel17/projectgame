import { create } from 'zustand'

const useAuthStore = create((set, get) => ({
  // User auth state
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,

  // Admin auth state
  adminToken: null,
  adminUsername: null,
  isAdminAuthenticated: false,

  setAuth: (user, accessToken, refreshToken) => set({
    user,
    accessToken,
    refreshToken,
    isAuthenticated: true,
    isLoading: false,
  }),

  setAccessToken: (accessToken) => set({ accessToken }),

  updateBalance: (coin_balance) => set((state) => ({
    user: state.user ? { ...state.user, coin_balance } : state.user,
  })),

  logout: () => {
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('access_token')
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    })
  },

  setLoading: (isLoading) => set({ isLoading }),

  setAdminAuth: (adminToken, adminUsername) => {
    localStorage.setItem('admin_token', adminToken)
    set({ adminToken, adminUsername, isAdminAuthenticated: true })
  },

  adminLogout: () => {
    localStorage.removeItem('admin_token')
    set({ adminToken: null, adminUsername: null, isAdminAuthenticated: false })
  },

  initFromStorage: () => {
    const accessToken = localStorage.getItem('access_token')
    const refreshToken = localStorage.getItem('refresh_token')
    const adminToken = localStorage.getItem('admin_token')

    if (adminToken) {
      set({ adminToken, isAdminAuthenticated: true })
    }

    if (accessToken && refreshToken) {
      // Will be validated by API interceptor
      set({ accessToken, refreshToken, isLoading: true })
    } else {
      set({ isLoading: false })
    }
  },
}))

export default useAuthStore
