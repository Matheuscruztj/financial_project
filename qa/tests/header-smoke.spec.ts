import { test, expect } from '@playwright/test'

test.describe('Header Smoke', () => {
  test('Navigates header links after login', async ({ page }) => {
    await page.goto('/')
    const email = `smoke.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.getByRole('link', { name: 'Accounts' }).click()
    await expect(page).toHaveURL(/\/accounts$/)
    await page.getByRole('link', { name: 'Transactions' }).click()
    await expect(page).toHaveURL(/\/transactions$/)
    await page.getByRole('link', { name: 'Auth' }).click()
    await expect(page).toHaveURL(/\/?$/)
  })
})
