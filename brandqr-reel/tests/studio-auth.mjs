import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: process.env.BRANDQR_CHROME,
  channel: process.env.BRANDQR_CHROME ? undefined : 'chrome',
  headless: true,
})
const origin = new URL(process.env.BRANDQR_URL || 'http://127.0.0.1:5173').origin
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  await page.goto(origin)
  await page.getByRole('link', { name: 'Open studio', exact: true }).click()
  await page.waitForURL(origin + '/sign-in?from=studio')
  await page.getByRole('button', { name: 'Sign in with Google' }).waitFor()
  await page.goto(origin + '/studio')
  await page.waitForURL(origin + '/sign-in?from=studio')

  await page.route(/\/src\/auth\.js(\?|$)/, route => route.fulfill({
    contentType: 'application/javascript',
    body: `
      const session = { user: { id: 'test-owner' } }
      export const authConfigured = true
      export async function loadAuth() {
        return {
          onAuthStateChange(callback) {
            callback('INITIAL_SESSION', session)
            return { data: { subscription: { unsubscribe() {} } } }
          },
          async exchangeCodeForSession() { return { data: { session } } }
        }
      }
      export async function loadSupabase() {}
    `,
  }))
  await page.evaluate(() => sessionStorage.setItem('brandqr:auth-return', 'studio'))
  await page.goto(origin + '/auth/callback?code=test')
  await page.waitForURL(origin + '/#/studio')
  await page.getByLabel('Website URL').fill('example.org/menu')
  assert.equal(await page.getByRole('radio', { name: 'Static', exact: true }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Create dynamic QR', exact: true }).isEnabled(), true)
  assert.equal(await page.getByRole('button', { name: 'Download PNG', exact: true }).count(), 0)
  console.log('Passed signed-out redirects and studio return with a test session.')
} finally {
  await browser.close()
}
