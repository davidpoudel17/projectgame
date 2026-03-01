import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminService } from '../services/adminService'
import useAuthStore from '../store/authStore'

export default function AdminLoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { setAdminAuth } = useAuthStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await adminService.login(username.trim(), password)
      setAdminAuth(data.token, data.username)
      navigate('/admin')
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid admin credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-arcade-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">⚙️</div>
          <h1 className="font-arcade text-xl text-arcade-secondary">ADMIN PANEL</h1>
        </div>

        <div className="card border border-arcade-secondary">
          <h2 className="text-arcade-secondary font-bold text-center mb-6">ADMINISTRATOR LOGIN</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-arcade-muted text-xs uppercase tracking-widest mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Admin username"
                className="input-field"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="block text-arcade-muted text-xs uppercase tracking-widest mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Admin password"
                className="input-field"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="bg-arcade-danger bg-opacity-10 border border-arcade-danger rounded p-3 text-arcade-danger text-sm">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-arcade-secondary text-arcade-bg font-bold rounded
                hover:bg-opacity-90 transition-all active:scale-95 disabled:opacity-50">
              {loading ? 'VERIFYING...' : 'ACCESS PANEL'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
