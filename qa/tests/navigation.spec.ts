import { test, expect } from '@playwright/test'

test.describe('Navigation and Protection', () => {
  test('Protects routes without token and allows with token', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/?$/)

    const email = `nav.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  })
})
