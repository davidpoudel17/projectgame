import React, { useEffect, useState } from 'react'
import AdminSidebar from '../components/admin/AdminSidebar'
import { adminService } from '../services/adminService'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService.getDashboard()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const statCards = stats ? [
    { label: 'Total Users', value: stats.total_users, icon: '👥', color: 'text-arcade-primary' },
    { label: 'Active Users', value: stats.active_users, icon: '✅', color: 'text-arcade-success' },
    { label: 'Inactive Users', value: stats.inactive_users, icon: '🚫', color: 'text-arcade-danger' },
    { label: 'Total Coins', value: stats.total_coins_in_circulation?.toLocaleString(), icon: '🪙', color: 'text-arcade-warning' },
    { label: 'Total Logins', value: stats.total_logins_ever?.toLocaleString(), icon: '🔐', color: 'text-arcade-secondary' },
  ] : []

  return (
    <div className="flex min-h-screen bg-arcade-bg">
      <AdminSidebar />
      <main className="flex-1 p-8">
        <h1 className="text-arcade-secondary font-bold text-2xl mb-8">DASHBOARD</h1>

        {loading ? (
          <div className="text-arcade-muted">Loading stats...</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {statCards.map((card) => (
              <div key={card.label} className="card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">{card.icon}</span>
                  <span className="text-arcade-muted text-xs uppercase tracking-widest">{card.label}</span>
                </div>
                <div className={`text-3xl font-bold ${card.color}`}>{card.value ?? '—'}</div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
