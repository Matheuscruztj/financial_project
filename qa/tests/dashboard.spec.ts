import { test, expect } from '@playwright/test'

test.describe('Dashboard', () => {
  test('Profile, metrics and cards', async ({ page }) => {
    await page.goto('/')
    const email = `dashboard.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Dashboard' }).click()

    await page.getByRole('button', { name: 'Profile' }).click()
    await expect(page.locator('pre')).toContainText(email, { timeout: 10000 })

    await page.getByRole('button', { name: 'Metrics' }).click()
    await expect(page.locator('pre')).toContainText('http_requests_total', { timeout: 10000 })

    await page.getByRole('button', { name: 'Refresh Balance' }).click()
    await page.getByRole('button', { name: 'Refresh Transactions' }).click()
    await expect(page.locator('text=Total Balance')).toBeVisible()
    await expect(page.locator('text=Recent Transactions')).toBeVisible()
  })
})
