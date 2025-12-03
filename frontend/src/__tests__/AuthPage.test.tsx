import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import AuthPage from '../pages/AuthPage'
import { AuthProvider } from '../context/AuthContext'

describe('AuthPage', () => {
  it('renders and performs mocked register and login', async () => {
    const user = userEvent.setup()

    // Mock fetch for register/login/me
    const originalFetch = global.fetch
    global.fetch = (async (url: any, init?: any) => {
      const u = String(url)
      if (u.endsWith('/api/auth/register')) {
        return new Response(JSON.stringify({ accessToken: 'mock-token', user: { email: 'test@example.com' } }), { status: 201 })
      }
      if (u.endsWith('/api/auth/login')) {
        return new Response(JSON.stringify({ accessToken: 'mock-token', user: { email: 'test@example.com' } }), { status: 200 })
      }
      if (u.endsWith('/api/auth/me')) {
        return new Response(JSON.stringify({ user: { email: 'test@example.com' } }), { status: 200 })
      }
      return new Response('{}', { status: 200 })
    }) as any

    render(
      <AuthProvider>
        <AuthPage />
      </AuthProvider>
    )

    // Fill inputs
    await user.type(screen.getByPlaceholderText('name'), 'Test User')
    await user.type(screen.getByPlaceholderText('email'), 'test@example.com')
    await user.type(screen.getByPlaceholderText('password'), 'Password123!')

    // Register
    await user.click(screen.getByRole('button', { name: 'Register' }))
    expect(await screen.findByTestId('auth-status')).toHaveTextContent('Logged in: test@example.com')

    // Login
    await user.click(screen.getByRole('button', { name: 'Login' }))
    expect(await screen.findByTestId('auth-status')).toHaveTextContent('Logged in: test@example.com')

    // Restore fetch
    global.fetch = originalFetch
  })
})
