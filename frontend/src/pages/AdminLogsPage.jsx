import React, { useEffect, useState } from 'react'
import AdminSidebar from '../components/admin/AdminSidebar'
import { adminService } from '../services/adminService'

const TABS = ['Activity Logs', 'Transactions', 'Admin Actions']

export default function AdminLogsPage() {
  const [activeTab, setActiveTab] = useState(0)
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [filterAccountId, setFilterAccountId] = useState('')

  const fetchData = async () => {
    setLoading(true)
    setData([])
    try {
      const params = filterAccountId ? { account_id: filterAccountId } : {}
      if (activeTab === 0) {
        const res = await adminService.getActivityLogs(params)
        setData(res.results || res)
      } else if (activeTab === 1) {
        const res = await adminService.getTransactions(params)
        setData(res.results || res)
      } else {
        const res = await adminService.getAdminActionLogs()
        setData(res.results || res)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeTab])

  return (
    <div className="flex min-h-screen bg-arcade-bg">
      <AdminSidebar />
      <main className="flex-1 p-8 overflow-auto">
        <h1 className="text-arcade-secondary font-bold text-2xl mb-8">LOGS & HISTORY</h1>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-arcade-border pb-4">
          {TABS.map((tab, idx) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(idx); setData([]) }}
              className={`px-4 py-2 rounded-t text-sm font-bold transition-all ${activeTab === idx
                ? 'bg-arcade-secondary text-arcade-bg'
                : 'text-arcade-muted hover:text-arcade-text'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Filter */}
        {activeTab < 2 && (
          <div className="flex gap-3 mb-6">
            <input
              className="input-field max-w-xs"
              placeholder="Filter by account ID..."
              value={filterAccountId}
              onChange={e => setFilterAccountId(e.target.value)}
            />
            <button onClick={fetchData} className="btn-secondary py-2 px-4">Filter</button>
            <button onClick={() => { setFilterAccountId(''); setTimeout(fetchData, 0) }} className="text-arcade-muted hover:text-arcade-text text-sm">Clear</button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="text-arcade-muted">Loading...</div>
        ) : activeTab === 0 ? (
          <ActivityLogTable data={data} />
        ) : activeTab === 1 ? (
          <TransactionTable data={data} />
        ) : (
          <AdminActionTable data={data} />
        )}
      </main>
    </div>
  )
}

function ActivityLogTable({ data }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-arcade-border">
            {['Time', 'Account', 'Action', 'IP', 'Detail'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-arcade-muted text-xs uppercase tracking-widest">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr><td colSpan={5} className="px-4 py-6 text-arcade-muted text-center">No records found</td></tr>
          ) : data.map(row => (
            <tr key={row.id} className="table-row">
              <td className="px-4 py-3 text-arcade-muted text-xs">{new Date(row.created_at).toLocaleString()}</td>
              <td className="px-4 py-3 font-mono text-arcade-primary text-xs">{row.account_id}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded text-xs font-bold
                  ${row.action === 'LOGIN' ? 'bg-arcade-success bg-opacity-20 text-arcade-success' :
                    row.action === 'LOGOUT' ? 'bg-arcade-muted bg-opacity-20 text-arcade-muted' :
                    row.action.includes('COIN') ? 'bg-arcade-warning bg-opacity-20 text-arcade-warning' :
                    'bg-arcade-primary bg-opacity-20 text-arcade-primary'
                  }`}>
                  {row.action}
                </span>
              </td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{row.ip_address || '—'}</td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{JSON.stringify(row.detail)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TransactionTable({ data }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-arcade-border">
            {['Time', 'Account', 'Type', 'Amount', 'Before', 'After', 'Note'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-arcade-muted text-xs uppercase tracking-widest">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr><td colSpan={7} className="px-4 py-6 text-arcade-muted text-center">No transactions found</td></tr>
          ) : data.map(row => (
            <tr key={row.id} className="table-row">
              <td className="px-4 py-3 text-arcade-muted text-xs">{new Date(row.created_at).toLocaleString()}</td>
              <td className="px-4 py-3 font-mono text-arcade-primary text-xs">{row.account_id}</td>
              <td className="px-4 py-3 text-xs font-bold text-arcade-secondary">{row.transaction_type}</td>
              <td className={`px-4 py-3 font-bold text-sm ${row.amount >= 0 ? 'text-arcade-success' : 'text-arcade-danger'}`}>
                {row.amount >= 0 ? '+' : ''}{row.amount.toLocaleString()}
              </td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{row.balance_before?.toLocaleString()}</td>
              <td className="px-4 py-3 text-arcade-text text-xs font-bold">{row.balance_after?.toLocaleString()}</td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{row.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AdminActionTable({ data }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-arcade-border">
            {['Time', 'Admin', 'Action', 'Target', 'IP', 'Detail'].map(h => (
              <th key={h} className="px-4 py-3 text-left text-arcade-muted text-xs uppercase tracking-widest">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr><td colSpan={6} className="px-4 py-6 text-arcade-muted text-center">No admin actions found</td></tr>
          ) : data.map(row => (
            <tr key={row.id} className="table-row">
              <td className="px-4 py-3 text-arcade-muted text-xs">{new Date(row.created_at).toLocaleString()}</td>
              <td className="px-4 py-3 text-arcade-secondary font-bold text-xs">{row.admin_username}</td>
              <td className="px-4 py-3 text-arcade-primary text-xs">{row.action}</td>
              <td className="px-4 py-3 font-mono text-xs">{row.target_account_id || '—'}</td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{row.ip_address || '—'}</td>
              <td className="px-4 py-3 text-arcade-muted text-xs">{JSON.stringify(row.detail)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
