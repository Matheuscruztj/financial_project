import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import TransactionsPage from '../pages/TransactionsPage'
import { AuthProvider } from '../context/AuthContext'

describe('TransactionsPage', () => {
  it('performs deposit and transfer (mocked)', async () => {
    const user = userEvent.setup()
    const originalFetch = global.fetch
    let accounts: any[] = [
      { _id: 'acc1', type: 'checking', currency: 'BRL', balance: 1000 },
      { _id: 'acc2', type: 'investment', currency: 'BRL', balance: 500 }
    ]
    global.fetch = (async (url: any, init?: any) => {
      const u = String(url)
      if (u.endsWith('/api/accounts') && !init?.method) {
        return new Response(JSON.stringify({ accounts }), { status: 200 })
      }
      if (u.endsWith('/api/transactions') && init?.method === 'POST') {
        const body = JSON.parse(init?.body || '{}')
        if (body.type === 'deposit') {
          const acc = accounts.find(a => a._id === body.accountId)
          acc.balance += body.amount
          return new Response(JSON.stringify({ status: 'ok' }), { status: 200 })
        }
        if (body.type === 'transfer') {
          const src = accounts.find(a => a._id === body.accountId)
          const dst = accounts.find(a => a._id === body.targetAccountId)
          src.balance -= body.amount
          dst.balance += body.amount
          return new Response(JSON.stringify({ status: 'ok' }), { status: 200 })
        }
        return new Response(JSON.stringify({ status: 'ok' }), { status: 200 })
      }
      return new Response('{}', { status: 200 })
    }) as any

    render(
      <AuthProvider>
        <TransactionsPage />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Load accounts' }))
    await user.selectOptions(screen.getAllByRole('combobox')[0], 'deposit')
    await user.type(screen.getByPlaceholderText('amount'), '150')
    const sourceSelect = screen.getAllByRole('combobox')[1]
    await user.selectOptions(sourceSelect, 'acc1')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    await user.selectOptions(screen.getAllByRole('combobox')[0], 'transfer')
    await user.type(screen.getByPlaceholderText('description'), 'Transfer test')
    await user.clear(screen.getByPlaceholderText('amount'))
    await user.type(screen.getByPlaceholderText('amount'), '50')
    const targetSelect = screen.getAllByRole('combobox')[2]
    await user.selectOptions(sourceSelect, 'acc1')
    await user.selectOptions(targetSelect, 'acc2')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    global.fetch = originalFetch
  })
})
