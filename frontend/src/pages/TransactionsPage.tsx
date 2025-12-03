import React, { useMemo, useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import { useAuth } from '../context/AuthContext'

type TxType = 'deposit' | 'withdraw' | 'transfer'

export default function TransactionsPage() {
  const { token, apiBase } = useAuth()
  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const [accounts, setAccounts] = useState<any[]>([])
  const [txType, setTxType] = useState<TxType>('deposit')
  const [txAmount, setTxAmount] = useState<number>(100)
  const [txDescription, setTxDescription] = useState<string>('')
  const [txSource, setTxSource] = useState<string>('')
  const [txTarget, setTxTarget] = useState<string>('')
  const [output, setOutput] = useState('')

  async function loadAccounts() {
    const res = await fetch(`${apiBase}/api/accounts`, { headers: authHeaders })
    const data = await res.json()
    setAccounts(data?.accounts || [])
  }

  async function createTransaction() {
    const res = await fetch(`${apiBase}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ accountId: txSource, type: txType, amount: txAmount, description: txDescription, targetAccountId: txType === 'transfer' ? txTarget : undefined })
    })
    const data = await res.json()
    setOutput(JSON.stringify(data, null, 2))
    await loadAccounts()
  }

  return (
    <section className="space-y-6">
      <div className="flex gap-2">
        <Button onClick={loadAccounts}>Load accounts</Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Bank Transaction</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select value={txType} onChange={e => setTxType(e.target.value as any)}>
            <option value="deposit">deposit</option>
            <option value="withdraw">withdraw</option>
            <option value="transfer">transfer</option>
          </Select>
          <Input placeholder="description" value={txDescription} onChange={e => setTxDescription(e.target.value)} />
          <Input type="number" placeholder="amount" value={txAmount} onChange={e => setTxAmount(Number(e.target.value))} />
          <Select value={txSource} onChange={e => setTxSource(e.target.value)}>
            <option value="">source account</option>
            {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
          </Select>
          {txType === 'transfer' && (
            <Select value={txTarget} onChange={e => setTxTarget(e.target.value)}>
              <option value="">target account</option>
              {accounts.map(acc => (<option key={acc._id} value={acc._id}>{acc._id} ({acc.type})</option>))}
            </Select>
          )}
          <Button variant="primary" onClick={createTransaction}>Submit</Button>
        </div>
      </div>

      <pre className="bg-slate-900/60 p-3 rounded border border-slate-800 whitespace-pre-wrap">{output}</pre>
    </section>
  )
}
