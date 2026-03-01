import React, { useEffect, useState, useCallback } from 'react'
import AdminSidebar from '../components/admin/AdminSidebar'
import { adminService } from '../services/adminService'

function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="card border border-arcade-secondary w-full max-w-md animate-slide-in">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-arcade-secondary font-bold text-lg">{title}</h3>
          <button onClick={onClose} className="text-arcade-muted hover:text-arcade-text">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  // Modals
  const [createModal, setCreateModal] = useState(false)
  const [coinModal, setCoinModal] = useState(null)
  const [passwordModal, setPasswordModal] = useState(null)
  const [createdUser, setCreatedUser] = useState(null)

  // Forms
  const [createForm, setCreateForm] = useState({ display_name: '', email: '', initial_coins: 100 })
  const [coinAmount, setCoinAmount] = useState('')
  const [coinNote, setCoinNote] = useState('')
  const [newPassword, setNewPassword] = useState('')

  const [actionResult, setActionResult] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminService.getUsers({ search, page })
      setUsers(data.results || data)
      setTotal(data.count || (data.results || data).length)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleCreateUser = async () => {
    setActionLoading(true)
    try {
      const result = await adminService.createUser(createForm)
      setCreatedUser(result)
      setCreateModal(false)
      fetchUsers()
    } catch (err) {
      alert(err.response?.data?.detail || 'Error creating user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleModifyCoins = async () => {
    if (!coinAmount || isNaN(parseInt(coinAmount))) return
    setActionLoading(true)
    try {
      const result = await adminService.modifyCoins(coinModal.account_id, parseInt(coinAmount), coinNote)
      setUsers(prev => prev.map(u => u.account_id === coinModal.account_id
        ? { ...u, coin_balance: result.new_balance }
        : u
      ))
      setCoinModal(null)
      setCoinAmount('')
      setCoinNote('')
    } catch (err) {
      alert(err.response?.data?.detail || 'Error modifying coins')
    } finally {
      setActionLoading(false)
    }
  }

  const handleToggle = async (user) => {
    try {
      const result = await adminService.toggleAccount(user.account_id)
      setUsers(prev => prev.map(u => u.account_id === user.account_id
        ? { ...u, is_active: result.is_active }
        : u
      ))
    } catch (err) {
      alert('Error toggling account')
    }
  }

  const handleResetPassword = async () => {
    setActionLoading(true)
    try {
      const result = await adminService.resetPassword(passwordModal.account_id, newPassword || null)
      setPasswordModal(null)
      setNewPassword('')
      alert(`New password: ${result.new_password}`)
    } catch (err) {
      alert('Error resetting password')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-arcade-bg">
      <AdminSidebar />
      <main className="flex-1 p-8 overflow-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-arcade-secondary font-bold text-2xl">USERS ({total})</h1>
          <button onClick={() => setCreateModal(true)} className="btn-success py-2">
            + CREATE USER
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by account ID or name..."
            className="input-field max-w-sm"
          />
        </div>

        {/* New user credentials popup */}
        {createdUser && (
          <div className="card border border-arcade-success mb-6 animate-slide-in">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-arcade-success font-bold mb-2">✅ User Created Successfully</p>
                <p className="text-arcade-text text-sm">Account ID: <strong className="text-arcade-primary font-mono">{createdUser.account_id}</strong></p>
                <p className="text-arcade-text text-sm">Password: <strong className="text-arcade-warning font-mono">{createdUser.password}</strong></p>
                <p className="text-arcade-muted text-xs mt-1">Save these credentials — password cannot be retrieved again.</p>
              </div>
              <button onClick={() => setCreatedUser(null)} className="text-arcade-muted hover:text-arcade-text">✕</button>
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="text-arcade-muted">Loading users...</div>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-arcade-border">
                  {['Account ID', 'Display Name', 'Balance', 'Games', 'Status', 'Created', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-arcade-muted text-xs uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.account_id} className="table-row">
                    <td className="px-4 py-3 font-mono text-arcade-primary font-bold text-sm">{user.account_id}</td>
                    <td className="px-4 py-3 text-arcade-text text-sm">{user.display_name || '—'}</td>
                    <td className="px-4 py-3 text-arcade-warning font-bold">🪙 {user.coin_balance?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-arcade-muted text-sm">{user.total_games_played}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${user.is_active ? 'bg-arcade-success bg-opacity-20 text-arcade-success' : 'bg-arcade-danger bg-opacity-20 text-arcade-danger'}`}>
                        {user.is_active ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-arcade-muted text-xs">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setCoinModal(user); setCoinAmount(''); }}
                          className="text-xs px-2 py-1 border border-arcade-warning text-arcade-warning rounded hover:bg-arcade-warning hover:text-black transition-all"
                        >
                          🪙 Coins
                        </button>
                        <button
                          onClick={() => handleToggle(user)}
                          className={`text-xs px-2 py-1 border rounded transition-all ${user.is_active
                            ? 'border-arcade-danger text-arcade-danger hover:bg-arcade-danger hover:text-white'
                            : 'border-arcade-success text-arcade-success hover:bg-arcade-success hover:text-black'
                          }`}
                        >
                          {user.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => setPasswordModal(user)}
                          className="text-xs px-2 py-1 border border-arcade-muted text-arcade-muted rounded hover:border-arcade-primary hover:text-arcade-primary transition-all"
                        >
                          🔑 Reset PW
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Create User Modal */}
      <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="CREATE NEW USER">
        <div className="space-y-4">
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">Display Name (optional)</label>
            <input className="input-field" placeholder="Player name" value={createForm.display_name}
              onChange={e => setCreateForm(f => ({ ...f, display_name: e.target.value }))} />
          </div>
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">Email (optional)</label>
            <input className="input-field" placeholder="email@example.com" type="email" value={createForm.email}
              onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
          </div>
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">Initial Coins</label>
            <input className="input-field" type="number" min="0" max="1000000" value={createForm.initial_coins}
              onChange={e => setCreateForm(f => ({ ...f, initial_coins: parseInt(e.target.value) || 100 }))} />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setCreateModal(false)} className="btn-secondary flex-1 py-2">Cancel</button>
            <button onClick={handleCreateUser} disabled={actionLoading} className="btn-success flex-1 py-2">
              {actionLoading ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Coins Modal */}
      <Modal isOpen={!!coinModal} onClose={() => setCoinModal(null)} title={`MODIFY COINS: ${coinModal?.account_id}`}>
        <div className="space-y-4">
          <p className="text-arcade-muted text-sm">Current balance: <span className="text-arcade-warning font-bold">🪙 {coinModal?.coin_balance?.toLocaleString()}</span></p>
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">Amount (positive = add, negative = deduct)</label>
            <input className="input-field" type="number" placeholder="e.g. 500 or -100" value={coinAmount}
              onChange={e => setCoinAmount(e.target.value)} />
          </div>
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">Note (optional)</label>
            <input className="input-field" placeholder="Reason for adjustment" value={coinNote}
              onChange={e => setCoinNote(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setCoinModal(null)} className="btn-secondary flex-1 py-2">Cancel</button>
            <button onClick={handleModifyCoins} disabled={actionLoading || !coinAmount}
              className={`flex-1 py-2 font-bold rounded transition-all ${parseInt(coinAmount) >= 0 ? 'btn-success' : 'btn-danger'}`}>
              {actionLoading ? 'Processing...' : parseInt(coinAmount) >= 0 ? `+ Add ${coinAmount}` : `- Deduct ${Math.abs(parseInt(coinAmount) || 0)}`}
            </button>
          </div>
        </div>
      </Modal>

      {/* Password Modal */}
      <Modal isOpen={!!passwordModal} onClose={() => { setPasswordModal(null); setNewPassword('') }} title={`RESET PASSWORD: ${passwordModal?.account_id}`}>
        <div className="space-y-4">
          <p className="text-arcade-muted text-sm">Leave blank to auto-generate a secure password.</p>
          <div>
            <label className="text-arcade-muted text-xs uppercase tracking-widest block mb-2">New Password (optional)</label>
            <input className="input-field" type="text" placeholder="Leave blank for auto-generate" value={newPassword}
              onChange={e => setNewPassword(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setPasswordModal(null); setNewPassword('') }} className="btn-secondary flex-1 py-2">Cancel</button>
            <button onClick={handleResetPassword} disabled={actionLoading} className="btn-primary flex-1 py-2">
              {actionLoading ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
