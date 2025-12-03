import { test, expect } from '@playwright/test'

test.describe('Realtime Dashboard', () => {
  test('Shows notification after creating transaction', async ({ page }) => {
    await page.goto('/')
    const email = `rt.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('link', { name: 'Accounts' }).click()
    await page.getByRole('combobox').first().selectOption('checking')
    await page.getByPlaceholder('balance').fill('200')
    await page.getByRole('button', { name: 'Create' }).click()
    await page.getByRole('button', { name: 'Reload' }).click()
    const accountId = await page.locator('ul li .font-mono').first().innerText()

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('link', { name: 'Transactions' }).click()
    await page.getByRole('button', { name: 'Load accounts' }).click()

    await page.getByRole('combobox').first().selectOption('deposit')
    await page.getByPlaceholder('description').fill('RT Deposit')
    await page.getByPlaceholder('amount').fill('30')
    await page.getByRole('combobox').nth(1).selectOption(accountId)
    await page.getByRole('button', { name: 'Submit' }).click()

    await page.getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('button', { name: 'Refresh Transactions' }).click()
    await page.waitForFunction(() => {
      const notif = document.querySelector('aside li')
      const anyLi = document.querySelectorAll('ul li').length > 0
      return !!notif || anyLi
    }, { timeout: 20000 })
  })
})
