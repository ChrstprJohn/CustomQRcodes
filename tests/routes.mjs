import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const remote = process.env.BRANDQR_URL
const server = remote ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = remote || `http://127.0.0.1:${server.httpServer.address().port}`
let browser

try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))

  const landingRoutes = [
    ['/', '/'],
    ['/home?source=direct', '/?source=direct'],
    ['/gallery', '/'],
    ['/benefits', '/#benefits'],
    ['/pricing', '/#pricing'],
    ['/faq', '/#faq'],
    ['/#plan-pro', '/#plan-pro'],
  ]
  for (const [path, canonical] of landingRoutes) {
    await page.goto('about:blank')
    assert.equal((await page.goto(new URL(path, base).href)).status(), 200, path)
    await page.getByRole('region', { name: 'Featured QR artwork' }).waitFor()
    assert.equal(page.url(), new URL(canonical, base).href)
    const section = new URL(canonical, base).hash
    if (section) await page.locator(section).waitFor()
  }

  await page.reload()
  await page.locator('#plan-pro').waitFor()
  assert.equal(new URL(page.url()).hash, '#plan-pro')
  await page.waitForFunction(() => document.querySelector('.reel-backdrop img').naturalWidth > 0)

  for (const path of ['/profile/qr/new', '/studio', '/#/studio']) {
    assert.equal((await page.goto(new URL(path, base).href)).status(), 200, path)
    await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await page.waitForURL(new URL('/profile/qr/new', base).href)
  }
  await page.getByRole('link', { name: 'Back to BrandQR' }).click()
  await page.getByRole('region', { name: 'Featured QR artwork' }).waitFor()

  assert.equal((await page.goto(new URL('/credits', base).href)).status(), 200)
  await page.getByRole('heading', { name: 'Artwork credits' }).waitFor()
  for (const prefix of ['/r/', '/s/']) {
    const response = await page.request.get(new URL(prefix + 'invalid-slug', base).href)
    assert.equal(response.status(), 404)
    assert.equal(await response.text(), 'QR link not found.')
  }
  assert.deepEqual(pageErrors, [])
  console.log('BrandQR route checks passed')
} finally {
  try {
    await browser?.close()
  } finally {
    await server?.close()
  }
}
