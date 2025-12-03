import React, { useMemo, useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import { useAuth } from '../context/AuthContext'

type AccountType = 'checking' | 'investment' | 'credit'

export default function AccountsPage() {
  const { token, apiBase } = useAuth()
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const [accounts, setAccounts] = useState<any[]>([])
  const [newAccountType, setNewAccountType] = useState<AccountType>('checking')
  const [newAccountBalance, setNewAccountBalance] = useState<number>(1000)
  const [newCreditLimit, setNewCreditLimit] = useState<number>(2000)
  const [output, setOutput] = useState('')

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

  return (
    <section className="space-y-8">
      <div className="space-y-4">
        <h2 className="text-lg font-medium">Create Account</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <Select value={newAccountType} onChange={e => setNewAccountType(e.target.value as AccountType)}>
            <option value="checking">checking</option>
            <option value="investment">investment</option>
            <option value="credit">credit</option>
          </Select>
          <Input type="number" placeholder="balance" value={newAccountBalance} onChange={e => setNewAccountBalance(Number(e.target.value))} />
          {newAccountType === 'credit' && (
            <Input type="number" placeholder="creditLimit" value={newCreditLimit} onChange={e => setNewCreditLimit(Number(e.target.value))} />
          )}
          <Button variant="primary" onClick={() => createAccount(newAccountType, 'BRL', newAccountType !== 'credit' ? newAccountBalance : undefined, newAccountType === 'credit' ? newCreditLimit : undefined)}>Create</Button>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Accounts</h2>
        <div className="flex gap-2">
          <Button onClick={loadAccounts}>Reload</Button>
        </div>
        <ul className="space-y-2">
          {accounts.map(acc => {
            const displayBalance = acc.type === 'credit' ? (acc.creditLimit ?? acc.balance) : acc.balance
            return (
              <li key={acc._id} className="p-3 rounded border border-slate-800 bg-slate-900/60">
                <div className="text-sm">
                  <span className="font-mono">{acc._id}</span> | {acc.type} | {acc.currency} | balance: <span className="font-semibold">{displayBalance}</span>
                  {acc.type === 'credit' && acc.creditLimit !== undefined && (
                    <span className="ml-2 text-slate-400">(limit: {acc.creditLimit})</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <pre className="bg-slate-900/60 p-3 rounded border border-slate-800 whitespace-pre-wrap">{output}</pre>
    </section>
  )
}
