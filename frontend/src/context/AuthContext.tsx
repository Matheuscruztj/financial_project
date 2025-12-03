import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

type AuthContextValue = {
  token: string
  setToken: (t: string) => void
  apiBase: string
  login: (email: string, password: string) => Promise<any>
  register: (name: string, email: string, password: string) => Promise<any>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string>('')
  const apiBase = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const defaultApi = origin.includes(':8080') ? origin.replace(':8080', ':30001') : 'http://localhost:30001'
    return import.meta.env.VITE_API_BASE_URL || defaultApi
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('accessToken') || ''
    if (saved) setToken(saved)
  }, [])

  useEffect(() => {
    if (token) localStorage.setItem('accessToken', token)
    else localStorage.removeItem('accessToken')
  }, [token])

  async function login(email: string, password: string) {
    const res = await fetch(`${apiBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await res.json()
    const t = data?.accessToken || ''
    setToken(t)
    if (t) localStorage.setItem('accessToken', t)
    return data
  }

  async function register(name: string, email: string, password: string) {
    const res = await fetch(`${apiBase}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    })
    const data = await res.json()
    const t = data?.accessToken || ''
    setToken(t)
    if (t) localStorage.setItem('accessToken', t)
    return data
  }

  function logout() {
    setToken('')
  }

  const value: AuthContextValue = { token, setToken, apiBase, login, register, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthContext not found')
  return ctx
}
