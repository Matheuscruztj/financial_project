import { test, expect } from '@playwright/test'

test.describe('Mutation Testing', () => {
  test('Intercept accounts response and mutate fields', async ({ page }) => {
    await page.route('**/api/accounts', async (route, request) => {
      if (request.method() === 'GET') {
        const mutated = {
          accounts: [
            { _id: 'mut1', type: 'checking', balance: '1000' },
            { _id: 'mut2', type: 'investment' } // missing currency/balance
          ]
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mutated) })
      } else {
        await route.continue()
      }
    })

    await page.goto('/')
    const email = `mutation.user.${Date.now()}@example.com`
    const password = 'Password123!'

    await page.getByPlaceholder('email').fill(email)
    await page.getByPlaceholder('password').fill(password)
    await page.getByRole('button', { name: 'Register' }).click()
    await page.waitForFunction(() => !!localStorage.getItem('accessToken'))

    await page.getByRole('link', { name: 'Accounts' }).click()
    await page.getByRole('button', { name: 'Reload' }).click()

    await expect(page.getByRole('listitem').first()).toBeVisible()
  })
})

