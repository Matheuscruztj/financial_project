import React, { useEffect, useMemo, useState } from 'react'
import Button from '../components/Button'
import { useAuth } from '../context/AuthContext'
import { useRealtime } from '../hooks/useRealtime'

export default function DashboardPage() {
  const { token, apiBase } = useAuth()
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const [notifications, setNotifications] = useState<string[]>([])
  const [output, setOutput] = useState('')
  const [balanceTotal, setBalanceTotal] = useState<number | null>(null)
  const [recent, setRecent] = useState<any[]>([])

  useRealtime(
    apiBase,
    token,
    authHeaders,
    (d: any) => {
      setNotifications(prev => [`Balance updated: ${d.balance}`, ...prev].slice(0, 20))
      setBalanceTotal(typeof d.balance === 'number' ? d.balance : balanceTotal)
    },
    (tx: any) => {
      const desc = tx?.description ? ` - ${tx.description}` : ''
      setNotifications(prev => [`New transaction: ${tx?.type} ${tx?.amount}${desc}`, ...prev].slice(0, 20))
      setRecent(prev => [tx, ...prev].slice(0, 5))
    }
  )

  async function me() {
    const res = await fetch(`${apiBase}/api/users/profile`, { headers: authHeaders })
    const data = await res.json()
    setOutput(JSON.stringify(data, null, 2))
  }

  async function metrics() {
    const res = await fetch(`${apiBase}/api/metrics`)
    const text = await res.text()
    setOutput(text)
  }

  async function loadSummary() {
    const res = await fetch(`${apiBase}/api/portfolio`, { headers: authHeaders })
    const data = await res.json()
    setBalanceTotal(data?.totalValue ?? null)
  }

  async function loadRecent() {
    const res = await fetch(`${apiBase}/api/portfolio/transactions`, { headers: authHeaders })
    const data = await res.json()
    const list = Array.isArray(data) ? data : []
    setRecent(list.slice(0, 5))
  }

  useEffect(() => {
    if (!token) return
    loadSummary()
    loadRecent()
  }, [token])

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Dashboard</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-slate-400 text-sm">Total Balance</div>
          <div className="text-2xl font-semibold">{balanceTotal !== null ? balanceTotal : '—'}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-slate-400 text-sm">Recent Transactions</div>
          <ul className="mt-2 space-y-1 text-sm">
            {recent.map((tx: any, i: number) => (
              <li key={i} className="flex justify-between">
                <span>{tx?.type}</span>
                <span className="font-mono">{tx?.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={me}>Profile</Button>
        <Button onClick={metrics}>Metrics</Button>
        <Button onClick={loadSummary}>Refresh Balance</Button>
        <Button onClick={loadRecent}>Refresh Transactions</Button>
      </div>
      <aside className="mt-3">
        <h3 className="text-sm font-semibold text-slate-400">Notifications</h3>
        <ul className="list-disc pl-5 space-y-1">
          {notifications.map((n, i) => (<li key={i}>{n}</li>))}
        </ul>
      </aside>
      <pre className="bg-slate-900/60 p-3 rounded border border-slate-800 whitespace-pre-wrap">{output}</pre>
    </section>
  )
}
