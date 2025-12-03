import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import AccountsPage from '../pages/AccountsPage'
import { AuthProvider } from '../context/AuthContext'

describe('AccountsPage', () => {
  it('creates and lists accounts (mocked)', async () => {
    const user = userEvent.setup()
    const originalFetch = global.fetch
    let accounts: any[] = []
    global.fetch = (async (url: any, init?: any) => {
      const u = String(url)
      if (u.endsWith('/api/accounts') && init?.method === 'POST') {
        const body = JSON.parse(init?.body || '{}')
        const acc = { _id: String(Date.now()), type: body.type, currency: body.currency, balance: body.balance ?? 0, creditLimit: body.creditLimit }
        accounts.push(acc)
        return new Response(JSON.stringify({ account: acc, message: 'Account created successfully' }), { status: 201 })
      }
      if (u.endsWith('/api/accounts') && !init?.method) {
        return new Response(JSON.stringify({ accounts }), { status: 200 })
      }
      return new Response('{}', { status: 200 })
    }) as any

    render(
      <AuthProvider>
        <AccountsPage />
      </AuthProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Reload' }))
    // Create checking
    await user.selectOptions(screen.getByRole('combobox'), 'checking')
    await user.clear(screen.getByPlaceholderText('balance'))
    await user.type(screen.getByPlaceholderText('balance'), '1000')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    await user.click(screen.getByRole('button', { name: 'Reload' }))
    expect(await screen.findByRole('listitem')).toBeVisible()

    global.fetch = originalFetch
  })
})
