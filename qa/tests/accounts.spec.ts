import { test, expect } from '@playwright/test'

test.describe('Accounts', () => {
  test('Create and list', async ({ page }) => {
    await page.goto('/')
    const email = `accounts.user.${Date.now()}@example.com`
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

    await page.getByRole('button', { name: 'Reload' }).click()
    await page.waitForSelector('ul li')
    await expect(page.locator('ul li').first()).toContainText('checking')
    await expect(page.locator('ul li').first()).toContainText('BRL')
  })
})
