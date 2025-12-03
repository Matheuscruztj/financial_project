import { test, expect } from '@playwright/test'

test.describe('Transactions Insufficient', () => {
  test('Withdraw above balance should fail', async ({ page }) => {
    await page.goto('/')
    const email = `insuff.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Accounts' }).click()
    await page.getByRole('combobox').first().selectOption('checking')
    await page.getByPlaceholder('balance').fill('100')
    await page.getByRole('button', { name: 'Create' }).click()
    await page.getByRole('button', { name: 'Reload' }).click()

    const accountId = await page.locator('ul li .font-mono').first().innerText()

    await page.getByRole('link', { name: 'Transactions' }).click()
    await page.getByRole('button', { name: 'Load accounts' }).click()
    await page.getByRole('combobox').first().selectOption('withdraw')
    await page.getByPlaceholder('description').fill('Big withdraw')
    await page.getByPlaceholder('amount').fill('1000')
    await page.getByRole('combobox').nth(1).selectOption(accountId)

    const [resp] = await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/transactions') && r.request().method() === 'POST'),
      page.getByRole('button', { name: 'Submit' }).click()
    ])
    expect(resp.status()).toBe(400)
  })
})
