import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import useAuthStore from '../store/authStore'
import api from '../services/api'

export default function GameLobbyPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sessRes, lbRes] = await Promise.all([
          api.get('/game/sessions/'),
          api.get('/game/leaderboard/?period=ALL_TIME'),
        ])
        setSessions(sessRes.data.results || sessRes.data)
        setLeaderboard(lbRes.data.entries || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  return (
    <div className="min-h-screen bg-arcade-bg">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="font-arcade text-4xl neon-text mb-4 animate-pulse-neon">
            GAME LOBBY
          </h1>
          <p className="text-arcade-muted">
            Welcome back, <span className="text-arcade-primary font-bold">{user?.account_id}</span>
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Coin Balance', value: user?.coin_balance?.toLocaleString(), icon: '🪙', color: 'text-arcade-warning' },
            { label: 'Games Played', value: user?.total_games_played, icon: '🎮', color: 'text-arcade-primary' },
            { label: 'Coins Earned', value: user?.total_coins_earned?.toLocaleString(), icon: '💰', color: 'text-arcade-success' },
            { label: 'Coins Spent', value: user?.total_coins_spent?.toLocaleString(), icon: '💸', color: 'text-arcade-secondary' },
          ].map((stat) => (
            <div key={stat.label} className="card text-center">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className={`text-2xl font-bold ${stat.color}`}>{stat.value ?? '—'}</div>
              <div className="text-arcade-muted text-xs mt-1 uppercase tracking-wide">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Play Button */}
        <div className="text-center mb-12">
          {(user?.coin_balance ?? 0) > 0 ? (
            <button
              onClick={() => navigate('/game')}
              className="btn-primary py-4 px-12 text-lg font-arcade tracking-wider shadow-neon"
            >
              ▶ PLAY NOW
            </button>
          ) : (
            <div className="text-arcade-danger font-bold text-xl">
              ⚠️ INSUFFICIENT COINS — Contact admin to top up
            </div>
          )}
        </div>

        {/* Grid: sessions + leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Sessions */}
          <div className="card">
            <h2 className="text-arcade-primary font-bold text-lg mb-4">Recent Sessions</h2>
            {loading ? (
              <p className="text-arcade-muted text-sm">Loading...</p>
            ) : sessions.length === 0 ? (
              <p className="text-arcade-muted text-sm">No sessions yet. Play your first game!</p>
            ) : (
              <div className="space-y-3">
                {sessions.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3 bg-arcade-bg rounded-lg border border-arcade-border">
                    <div>
                      <div className="text-arcade-text font-bold">Score: {s.score}</div>
                      <div className="text-arcade-muted text-xs">
                        {new Date(s.started_at).toLocaleDateString()} · {s.targets_hit} hits / {s.shots_fired} shots
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${s.net_coins >= 0 ? 'text-arcade-success' : 'text-arcade-danger'}`}>
                        {s.net_coins >= 0 ? '+' : ''}{s.net_coins} 🪙
                      </div>
                      <div className="text-xs text-arcade-muted">{s.duration_seconds}s</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Leaderboard */}
          <div className="card">
            <h2 className="neon-text-pink font-bold text-lg mb-4">🏆 Top Players</h2>
            {leaderboard.length === 0 ? (
              <p className="text-arcade-muted text-sm">No leaderboard data yet.</p>
            ) : (
              <div className="space-y-2">
                {leaderboard.slice(0, 10).map((entry, idx) => (
                  <div key={entry.account_id} className={`flex items-center gap-3 p-2 rounded-lg ${idx < 3 ? 'bg-arcade-border' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold
                      ${idx === 0 ? 'bg-yellow-500 text-black' : idx === 1 ? 'bg-gray-400 text-black' : idx === 2 ? 'bg-orange-600 text-white' : 'text-arcade-muted bg-arcade-bg'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <div className="text-arcade-text font-bold text-sm">{entry.display_name || entry.account_id}</div>
                    </div>
                    <div className="text-arcade-warning font-bold">{entry.score.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
