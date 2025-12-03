import React, { useEffect, useMemo, useState } from 'react'
import { io, Socket } from 'socket.io-client'

const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:30001'

type AccountType = 'checking' | 'investment' | 'credit'

function App() {
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [output, setOutput] = useState('')
  const [accounts, setAccounts] = useState<any[]>([])
  const [socket, setSocket] = useState<Socket | null>(null)
  const [notifications, setNotifications] = useState<string[]>([])

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  async function register() {
    const res = await fetch(`${apiBase}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: email.split('@')[0] || 'User', email, password })
    })
    const data = await res.json()
    setToken(data?.accessToken || '')
    setOutput(JSON.stringify(data, null, 2))
  }

  async function login() {
    const res = await fetch(`${apiBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await res.json()
    setToken(data?.accessToken || '')
    setOutput(JSON.stringify(data, null, 2))
    
  }

  async function me() {
    const res = await fetch(`${apiBase}/api/users/profile`, { headers: authHeaders })
    const data = await res.json()
    setOutput(JSON.stringify(data, null, 2))
  }

  async function loadAccounts() {
    const res = await fetch(`${apiBase}/api/accounts`, { headers: authHeaders })
    const data = await res.json()
    setAccounts(data?.accounts || [])
    setOutput(JSON.stringify(data, null, 2))
  }

  async function createAccount(type: AccountType, currency = 'BRL', balance?: number, creditLimit?: number) {
    const body: any = { type, currency }
    if (balance !== undefined) body.balance = balance
    if (type === 'credit' && creditLimit !== undefined) body.creditLimit = creditLimit
    const res = await fetch(`${apiBase}/api/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(body)
    })
    const data = await res.json()
    setOutput(JSON.stringify(data, null, 2))
    await loadAccounts()
  }

  async function createTransaction({ accountId, type, amount, description, targetAccountId }: { accountId: string, type: 'deposit' | 'withdraw' | 'transfer', amount: number, description: string, targetAccountId?: string }) {
    const res = await fetch(`${apiBase}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ accountId, type, amount, description, targetAccountId })
    })
    const data = await res.json()
    setOutput(JSON.stringify(data, null, 2))
    await loadAccounts()
  }

  async function metrics() {
    const res = await fetch(`${apiBase}/api/metrics`)
    const text = await res.text()
    setOutput(text)
  }

  useEffect(() => {
    if (!token) return
    const s = io(apiBase, { transports: ['websocket'], autoConnect: true })
    setSocket(s)
    const userIdFromProfile = async () => {
      const res = await fetch(`${apiBase}/api/users/profile`, { headers: authHeaders })
      const data = await res.json()
      const uid = data?.user?._id || data?._id || ''
      if (uid) s.emit('join-user', uid)
    }
    userIdFromProfile()
    s.on('balance-changed', (data: any) => {
      setNotifications(prev => [`Saldo atualizado: ${data.accountId} = ${data.balance ?? data.newBalance}`, ...prev].slice(0, 20))
      loadAccounts()
    })
    s.on('new-transaction', (tx: any) => {
      setNotifications(prev => [`Nova transação: ${tx.type} ${tx.amount}`, ...prev].slice(0, 20))
    })
    s.on('scheduled-transaction-executed', () => {
      setNotifications(prev => [`Transação agendada executada`, ...prev].slice(0, 20))
    })
    s.on('scheduled-transaction-failed', () => {
      setNotifications(prev => [`Falha em transação agendada`, ...prev].slice(0, 20))
    })
    return () => { s.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const [newAccountType, setNewAccountType] = useState<AccountType>('checking')
  const [newAccountBalance, setNewAccountBalance] = useState<number>(1000)
  const [newCreditLimit, setNewCreditLimit] = useState<number>(2000)

  const [txType, setTxType] = useState<'deposit' | 'withdraw' | 'transfer'>('deposit')
  const [txAmount, setTxAmount] = useState<number>(100)
  const [txDescription, setTxDescription] = useState<string>('')
  const [txSource, setTxSource] = useState<string>('')
  const [txTarget, setTxTarget] = useState<string>('')

  return (
    <div className="min-h-screen text-slate-100">
      

      <main className="max-w-6xl mx-auto px-4 py-6">
        <Route path="/" element={
          <section className="space-y-4">
            <h2 className="text-lg font-medium">Autenticação</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" placeholder="email" value={email} onChange={e => setEmail(e.target.value)} />
              <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" placeholder="password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <button className="px-4 py-2 rounded bg-brand hover:bg-brand-dark" onClick={register}>Registrar</button>
              <button className="px-4 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={login}>Entrar</button>
            </div>
          </section>
        } />
        <Route path="/dashboard" element={
          <section className="space-y-4">
            <h2 className="text-lg font-medium">Dashboard</h2>
            <div className="flex flex-wrap gap-2">
              <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={me}>Perfil</button>
              <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={loadAccounts}>Listar Contas</button>
              <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={metrics}>Métricas</button>
            </div>
            <aside className="mt-3">
              <h3 className="text-sm font-semibold text-slate-400">Notificações</h3>
              <ul className="list-disc pl-5 space-y-1">
                {notifications.map((n, i) => (<li key={i}>{n}</li>))}
              </ul>
            </aside>
          </section>
        } />
        <Route path="/accounts" element={
          <>
            <section className="space-y-4">
              <h2 className="text-lg font-medium">Criar Conta</h2>
              <div className="flex flex-wrap gap-3 items-center">
                <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={newAccountType} onChange={e => setNewAccountType(e.target.value as AccountType)}>
                  <option value="checking">checking</option>
                  <option value="investment">investment</option>
                  <option value="credit">credit</option>
                </select>
                <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" type="number" placeholder="balance" value={newAccountBalance} onChange={e => setNewAccountBalance(Number(e.target.value))} />
                {newAccountType === 'credit' && (
                  <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" type="number" placeholder="creditLimit" value={newCreditLimit} onChange={e => setNewCreditLimit(Number(e.target.value))} />
                )}
                <button className="px-4 py-2 rounded bg-brand hover:bg-brand-dark" onClick={() => createAccount(newAccountType, 'BRL', newAccountType !== 'credit' ? newAccountBalance : undefined, newAccountType === 'credit' ? newCreditLimit : undefined)}>Criar</button>
              </div>
            </section>
            <section className="space-y-4">
              <h2 className="text-lg font-medium">Contas</h2>
              <div className="flex gap-2">
                <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={loadAccounts}>Recarregar</button>
              </div>
              <ul className="space-y-2">
                {accounts.map(acc => (
                  <li key={acc._id} className="p-3 rounded border border-slate-800 bg-slate-900/60">
                    <div className="text-sm">
                      <span className="font-mono">{acc._id}</span> | {acc.type} | {acc.currency} | saldo: <span className="font-semibold">{acc.balance}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        } />
        <Route path="/transactions" element={
          <section className="space-y-4">
            <h2 className="text-lg font-medium">Transação Bancária</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txType} onChange={e => setTxType(e.target.value as any)}>
                <option value="deposit">deposit</option>
                <option value="withdraw">withdraw</option>
                <option value="transfer">transfer</option>
              </select>
              <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" placeholder="descrição" value={txDescription} onChange={e => setTxDescription(e.target.value)} />
              <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" type="number" placeholder="valor" value={txAmount} onChange={e => setTxAmount(Number(e.target.value))} />
              <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txSource} onChange={e => setTxSource(e.target.value)}>
                <option value="">source account</option>
                {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
              </select>
              {txType === 'transfer' && (
                <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txTarget} onChange={e => setTxTarget(e.target.value)}>
                  <option value="">target account</option>
                  {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
                </select>
              )}
              <button className="px-4 py-2 rounded bg-brand hover:bg-brand-dark" onClick={() => createTransaction({ accountId: txSource, type: txType, amount: txAmount, description: txDescription, targetAccountId: txType === 'transfer' ? txTarget : undefined })}>Enviar</button>
            </div>
          </section>
        } />
        

        <section className="space-y-3">
          <h2 className="text-lg font-medium">Token</h2>
          <textarea className="w-full px-3 py-2 rounded bg-slate-800 border border-slate-700" value={token} onChange={e => setToken(e.target.value)} rows={3} />
          <div className="flex flex-wrap gap-2">
            <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={me}>Perfil</button>
            <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={loadAccounts}>Listar Contas</button>
            <button className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600" onClick={metrics}>Métricas</button>
          </div>
        </section>

      <section style={{ marginBottom: '1rem' }}>
        <h2>Criar Conta</h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={newAccountType} onChange={e => setNewAccountType(e.target.value as AccountType)}>
            <option value="checking">checking</option>
            <option value="investment">investment</option>
            <option value="credit">credit</option>
          </select>
          <input type="number" placeholder="balance" value={newAccountBalance} onChange={e => setNewAccountBalance(Number(e.target.value))} />
          {newAccountType === 'credit' && (
            <input type="number" placeholder="creditLimit" value={newCreditLimit} onChange={e => setNewCreditLimit(Number(e.target.value))} />
          )}
          <button onClick={() => createAccount(newAccountType, 'BRL', newAccountType !== 'credit' ? newAccountBalance : undefined, newAccountType === 'credit' ? newCreditLimit : undefined)}>Criar</button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Transação Bancária</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txType} onChange={e => setTxType(e.target.value as any)}>
            <option value="deposit">deposit</option>
            <option value="withdraw">withdraw</option>
            <option value="transfer">transfer</option>
          </select>
          <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" placeholder="descrição" value={txDescription} onChange={e => setTxDescription(e.target.value)} />
          <input className="px-3 py-2 rounded bg-slate-800 border border-slate-700" type="number" placeholder="valor" value={txAmount} onChange={e => setTxAmount(Number(e.target.value))} />
          <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txSource} onChange={e => setTxSource(e.target.value)}>
            <option value="">source account</option>
            {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
          </select>
          {txType === 'transfer' && (
            <select className="px-3 py-2 rounded bg-slate-800 border border-slate-700" value={txTarget} onChange={e => setTxTarget(e.target.value)}>
              <option value="">target account</option>
              {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
            </select>
          )}
          <button className="px-4 py-2 rounded bg-brand hover:bg-brand-dark" onClick={() => createTransaction({ accountId: txSource, type: txType, amount: txAmount, description: txDescription, targetAccountId: txType === 'transfer' ? txTarget : undefined })}>Enviar</button>
        </div>
      </section>

      <section style={{ marginBottom: '1rem' }}>
        <h2>Contas</h2>
        <ul>
          {accounts.map(acc => (
            <li key={acc._id}>
              {acc._id} | {acc.type} | {acc.currency} | saldo: {acc.balance}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Saída</h2>
        <pre className="bg-slate-900/60 p-3 rounded border border-slate-800 whitespace-pre-wrap">{output}</pre>
      </section>
      </main>
    </div>
  )
}

export default App
