import { test, expect } from '@playwright/test'

test.describe('Session Persistence', () => {
  test('Keeps access to protected routes after reload', async ({ page }) => {
    await page.goto('/')
    const email = `session.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.reload()
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
  })
})
