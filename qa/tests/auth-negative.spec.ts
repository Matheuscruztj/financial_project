import { test, expect } from '@playwright/test'

test.describe('Negative Authentication', () => {
  test('Invalid login shows error', async ({ page }) => {
    await page.goto('/')
    const email = `invalid.user.${Date.now()}@example.com`

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill('wrong')
    await page.getByRole('button', { name: 'Login' }).click()

    await expect(page.locator('.text-red-400')).toHaveText(/Failed to fetch( profile)?|Invalid credentials/)
    await expect(page).toHaveURL(/\/?$/)
  })
})
