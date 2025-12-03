import { test, expect } from '@playwright/test'

test.describe('Accounts Negative', () => {
  test('Create account with negative balance should fail', async ({ page }) => {
    await page.goto('/')
    const email = `accounts.neg.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

  await page.getByRole('link', { name: 'Accounts' }).click()
  await page.getByRole('combobox').first().selectOption('checking')
  await page.getByPlaceholder('balance').fill('-100')
  const [resp] = await Promise.all([
    page.waitForResponse(r => r.url().includes('/api/accounts') && r.request().method() === 'POST'),
    page.getByRole('button', { name: 'Create' }).click()
  ])
  expect(resp.status()).toBe(400)
  })
})
