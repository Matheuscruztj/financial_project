import { test, expect } from '@playwright/test'

test.describe('Transactions', () => {
  test('Deposit and transfer', async ({ page }) => {
    test.setTimeout(15000)
    await page.goto('/')
    const email = `transactions.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Accounts' }).click()

    await page.getByRole('combobox').first().selectOption('checking')
    await page.getByPlaceholder('balance').fill('1000')
    await page.getByRole('button', { name: 'Create' }).click()

    await page.getByRole('combobox').first().selectOption('investment')
    await page.getByPlaceholder('balance').fill('500')
    await page.getByRole('button', { name: 'Create' }).click()

    await page.getByRole('button', { name: 'Reload' }).click()

    const firstAccountId = await page.locator('ul li .font-mono').first().innerText()
    const secondAccountId = await page.locator('ul li .font-mono').nth(1).innerText()

    await page.getByRole('link', { name: 'Transactions' }).click()
    await page.getByRole('button', { name: 'Load accounts' }).click()
    const sourceSelect = page.getByRole('combobox').nth(1)
    await expect(sourceSelect.locator(`option[value="${firstAccountId}"]`)).toBeAttached()

    await page.getByRole('combobox').first().selectOption('deposit')
    await page.getByPlaceholder('amount').fill('150')
    await sourceSelect.selectOption(firstAccountId)
    await page.getByRole('button', { name: 'Submit' }).click()

    await page.getByRole('combobox').first().selectOption('transfer')
    await page.getByPlaceholder('description').fill('Transfer test')
    await page.getByPlaceholder('amount').fill('50')
    const targetSelect = page.getByRole('combobox').nth(2)
    await expect(targetSelect.locator(`option[value="${secondAccountId}"]`)).toBeAttached()
    await sourceSelect.selectOption(firstAccountId)
    await targetSelect.selectOption(secondAccountId)
    await page.getByRole('button', { name: 'Submit' }).click()

    await expect(page.locator('pre')).toContainText('status', { timeout: 10000 })
  })
})
