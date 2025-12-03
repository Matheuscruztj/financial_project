import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('Register and profile', async ({ page }) => {
    await page.goto('/')
    const email = `test.user.${Date.now()}@example.com`
    const password = 'Password123!'

    page.on('console', msg => console.log('browser console:', msg.type(), msg.text()))
    page.on('requestfailed', req => console.log('request failed:', req.url(), req.failure()?.errorText))
    page.on('response', resp => {
      if (resp.url().includes('/api')) console.log('api response:', resp.status(), resp.url())
    })
    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))
    await expect(page.locator('pre')).toContainText(email, { timeout: 10000 })
  })

  test('Login and profile', async ({ page }) => {
    await page.goto('/')
    const email = `login.user.${Date.now()}@example.com`
    const password = 'Password123!'

    page.on('console', msg => console.log('browser console:', msg.type(), msg.text()))
    page.on('requestfailed', req => console.log('request failed:', req.url(), req.failure()?.errorText))
    page.on('response', resp => {
      if (resp.url().includes('/api')) console.log('api response:', resp.status(), resp.url())
    })
    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.getByRole('button', { name: 'Login' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))
    await expect(page.locator('pre')).toContainText(email, { timeout: 10000 })
  })
})
