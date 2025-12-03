import React, { useMemo, useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const { register, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentEmail, setCurrentEmail] = useState('')

  const apiBase = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const defaultApi = origin.includes(':8080') ? origin.replace(':8080', ':30001') : 'http://localhost:30001'
    return import.meta.env.VITE_API_BASE_URL || defaultApi
  }, [])

  async function handleRegister() {
    setLoading(true)
    setError('')
    const finalName = (name || '').replace(/[^a-zA-ZÀ-ÿ\s]/g, ' ').trim() || 'User'
    try {
      await register(finalName, email, password)
      const res = await fetch(`${apiBase}/api/auth/me`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken') || ''}` } })
      if (!res.ok) throw new Error('Failed to fetch profile')
      const data = await res.json()
      setOutput(JSON.stringify(data, null, 2))
      const e = data?.user?.email || data?.email || ''
      if (e) setCurrentEmail(e)
    } catch (e: any) {
      setError(e?.message || 'Registration error')
    } finally {
      setLoading(false)
    }
  }

  async function handleLogin() {
    setLoading(true)
    setError('')
    try {
      await login(email, password)
      const res = await fetch(`${apiBase}/api/auth/me`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken') || ''}` } })
      if (!res.ok) throw new Error('Failed to fetch profile')
      const data = await res.json()
      setOutput(JSON.stringify(data, null, 2))
      const e = data?.user?.email || data?.email || ''
      if (e) setCurrentEmail(e)
    } catch (e: any) {
      setError(e?.message || 'Login error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">Authentication</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input placeholder="name" value={name} onChange={e => setName(e.target.value)} />
        <Input placeholder="email" value={email} onChange={e => setEmail(e.target.value)} />
        <Input placeholder="password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      </div>
      <div className="flex gap-2 items-center">
        <Button variant="primary" onClick={handleRegister} disabled={loading}>Register</Button>
        <Button onClick={handleLogin} disabled={loading}>Login</Button>
        {loading && <span className="text-sm text-slate-400">Loading...</span>}
      </div>
      {currentEmail && (
        <div data-testid="auth-status" className="text-sm text-emerald-400">Logged in: {currentEmail}</div>
      )}
      {error && <div className="text-sm text-red-400">{error}</div>}
      <pre className="bg-slate-900/60 p-3 rounded border border-slate-800 whitespace-pre-wrap">{output}</pre>
    </section>
  )
}
