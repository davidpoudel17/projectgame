import { useEffect } from 'react'
import useAuthStore from '../store/authStore'
import { authService } from '../services/authService'

export function useAuth() {
  const store = useAuthStore()

  useEffect(() => {
    const init = async () => {
      const accessToken = localStorage.getItem('access_token')
      const refreshToken = localStorage.getItem('refresh_token')

      if (!accessToken || !refreshToken) {
        store.setLoading(false)
        return
      }

      try {
        const profile = await authService.getProfile()
        store.setAuth(profile, accessToken, refreshToken)
      } catch {
        store.logout()
      }
    }
    init()
  }, [])

  return store
}
