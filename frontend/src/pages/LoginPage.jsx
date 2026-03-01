import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { authService } from '../services/authService'
import useAuthStore from '../store/authStore'

export default function LoginPage() {
  const [accountId, setAccountId] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { setAuth } = useAuthStore()

  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!accountId.trim() || !password.trim()) {
      setError('Please enter your Account ID and password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const { access, refresh, user } = await authService.login(accountId.trim().toUpperCase(), password)
      setAuth(user, access, refresh)
      navigate(from, { replace: true })
    } catch (err) {
      const msg = err.response?.data?.detail
        || err.response?.data?.account_id?.[0]
        || err.response?.data?.password?.[0]
        || 'Invalid credentials. Please try again.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-arcade-bg flex flex-col items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-5 animate-float"
            style={{
              width: 4 + Math.random() * 8 + 'px',
              height: 4 + Math.random() * 8 + 'px',
              background: i % 2 === 0 ? '#00d4ff' : '#ff00ff',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              animationDelay: Math.random() * 3 + 's',
              animationDuration: 3 + Math.random() * 3 + 's',
            }}
          />
        ))}
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="text-5xl mb-4">🎯</div>
          <h1 className="font-arcade text-3xl neon-text tracking-wider animate-flicker">
            ARCADE SHOT
          </h1>
          <p className="text-arcade-muted mt-3 text-sm">SHOOT · EARN · REPEAT</p>
        </div>

        {/* Card */}
        <div className="card border border-arcade-border shadow-neon">
          <h2 className="text-arcade-primary font-bold text-center mb-6 text-lg tracking-wide">
            PLAYER LOGIN
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-arcade-muted text-xs font-bold uppercase mb-2 tracking-widest">
                Account ID
              </label>
              <input
                type="text"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value.toUpperCase())}
                placeholder="ENTER YOUR ACCOUNT ID"
                maxLength={16}
                className="input-field font-mono tracking-widest text-arcade-primary"
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-arcade-muted text-xs font-bold uppercase mb-2 tracking-widest">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ENTER PASSWORD"
                className="input-field"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="bg-arcade-danger bg-opacity-10 border border-arcade-danger rounded-lg p-3
                text-arcade-danger text-sm animate-slide-in">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-sm tracking-widest"
            >
              {loading ? 'AUTHENTICATING...' : 'START PLAYING →'}
            </button>
          </form>
        </div>

        <p className="text-center text-arcade-muted text-xs mt-6">
          Contact admin if you don't have an account
        </p>
      </div>
    </div>
  )
}
