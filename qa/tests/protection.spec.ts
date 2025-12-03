import { test, expect } from '@playwright/test'

test.describe('Route Protection', () => {
  test('Accounts redirects without token', async ({ page }) => {
    await page.goto('/accounts')
    await expect(page).toHaveURL(/\/?$/)
  })

  test('Transactions redirects without token', async ({ page }) => {
    await page.goto('/transactions')
    await expect(page).toHaveURL(/\/?$/)
  })
})
