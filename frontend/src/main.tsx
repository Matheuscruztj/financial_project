import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom'
import App from './App'
import './index.css'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import AccountsPage from './pages/AccountsPage'
import TransactionsPage from './pages/TransactionsPage'

function Protected({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  if (!token) return <Navigate to="/" replace />
  return <>{children}</>
}

function Shell() {
  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-10 bg-slate-900/70 backdrop-blur border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight">Investment Portfolio</h1>
          <nav className="flex gap-3 text-sm">
            <Link className="px-3 py-1 rounded hover:bg-slate-800" to="/">Auth</Link>
            <Link className="px-3 py-1 rounded hover:bg-slate-800" to="/dashboard">Dashboard</Link>
            <Link className="px-3 py-1 rounded hover:bg-slate-800" to="/accounts">Accounts</Link>
            <Link className="px-3 py-1 rounded hover:bg-slate-800" to="/transactions">Transactions</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<AuthPage />} />
          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/accounts" element={<Protected><AccountsPage /></Protected>} />
          <Route path="/transactions" element={<Protected><TransactionsPage /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
)
