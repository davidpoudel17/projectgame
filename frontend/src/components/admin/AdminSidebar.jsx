import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { adminService } from '../../services/adminService'

const NAV_ITEMS = [
  { path: '/admin', label: 'Dashboard', icon: '📊', exact: true },
  { path: '/admin/users', label: 'Users', icon: '👥' },
  { path: '/admin/logs', label: 'Logs', icon: '📋' },
]

export default function AdminSidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { adminUsername, adminLogout } = useAuthStore()

  const handleLogout = async () => {
    await adminService.logout()
    adminLogout()
    navigate('/admin/login')
  }

  return (
    <aside className="w-64 bg-arcade-card border-r border-arcade-border min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-arcade-border">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚙️</span>
          <div>
            <div className="font-arcade text-arcade-secondary text-xs">ADMIN PANEL</div>
            <div className="text-arcade-muted text-xs">{adminUsername}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all
                ${isActive
                  ? 'bg-arcade-secondary bg-opacity-20 text-arcade-secondary border border-arcade-secondary border-opacity-30'
                  : 'text-arcade-muted hover:text-arcade-text hover:bg-arcade-border'
                }`}
            >
              <span>{item.icon}</span>
              <span className="text-sm font-bold">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-arcade-border">
        <button
          onClick={handleLogout}
          className="w-full py-2 px-4 border border-arcade-danger text-arcade-danger rounded
            hover:bg-arcade-danger hover:text-white transition-all text-sm font-bold"
        >
          LOGOUT
        </button>
      </div>
    </aside>
  )
}
