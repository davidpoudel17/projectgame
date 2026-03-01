import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { authService } from '../services/authService'
import wsManager from '../ws/WebSocketManager'

export default function Navbar() {
  const { user, logout, refreshToken } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    wsManager.disconnect()
    await authService.logout(refreshToken)
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-arcade-card border-b border-arcade-border px-6 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <span className="font-arcade text-arcade-primary text-sm tracking-wider animate-flicker">
            ARCADE SHOT
          </span>
        </Link>

        <div className="flex items-center gap-6">
          {/* Balance */}
          <div className="flex items-center gap-2 bg-arcade-bg border border-arcade-border rounded-lg px-4 py-2">
            <span className="text-arcade-warning text-lg">🪙</span>
            <span className="text-arcade-warning font-bold">
              {user?.coin_balance?.toLocaleString() ?? '—'}
            </span>
          </div>

          {/* Account info */}
          <div className="text-right">
            <div className="text-arcade-primary text-sm font-bold">{user?.account_id}</div>
            {user?.display_name && (
              <div className="text-arcade-muted text-xs">{user.display_name}</div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="btn-secondary text-sm py-2 px-4"
          >
            LOGOUT
          </button>
        </div>
      </div>
    </nav>
  )
}
