import { test, expect } from '@playwright/test'

test.describe('Transactions Negative', () => {
  test('Transfer to non-existent account should fail', async ({ page }) => {
    await page.goto('/')
    const email = `tx.neg.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Accounts' }).click()
    await page.getByRole('combobox').first().selectOption('checking')
    await page.getByPlaceholder('balance').fill('1000')
    await page.getByRole('button', { name: 'Create' }).click()
    await page.getByRole('button', { name: 'Reload' }).click()

    const accountId = await page.locator('ul li .font-mono').first().innerText()

    await page.getByRole('link', { name: 'Transactions' }).click()
    await page.getByRole('button', { name: 'Load accounts' }).click()

    await page.getByRole('combobox').first().selectOption('transfer')
    await page.getByPlaceholder('description').fill('Negative')
    await page.getByPlaceholder('amount').fill('50')
    await page.getByRole('combobox').nth(1).selectOption(accountId)
    await page.getByRole('button', { name: 'Submit' }).click()

    await expect(page.locator('pre')).toContainText('Validation failed', { timeout: 10000 })
  })
})
