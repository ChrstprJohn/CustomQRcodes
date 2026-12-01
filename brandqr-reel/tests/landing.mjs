import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const origin = new URL(process.env.BRANDQR_URL || 'http://127.0.0.1:5173').origin
const screen = process.argv.includes('--screenshots')
const browser = await chromium.launch({
  executablePath: process.env.BRANDQR_CHROME,
  channel: process.env.BRANDQR_CHROME ? undefined : 'chrome',
  headless: true,
})

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin)
  await page.getByRole('heading', { name: 'Make it worth scanning.' }).waitFor()
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.bqr-reel-controls')).opacity === '1')
  if (screen) await page.screenshot({ path: resolve('preview.jpg'), type: 'jpeg', quality: 90 })

  const caption = page.locator('.bqr-reel-caption')
  const previous = page.getByRole('button', { name: 'Previous artwork', exact: true })
  const next = page.getByRole('button', { name: 'Next artwork', exact: true })
  await previous.click()
  assert.match(await caption.innerText(), /12 \/ 12.*Deer in the Woods/s)
  await next.click()
  await next.press('ArrowRight')
  assert.match(await caption.innerText(), /02 \/ 12.*Blue Hour Ceramic/s)
  const active = page.locator('[data-bqr-active]')
  await active.hover()
  await page.waitForFunction(() => {
    const button = document.querySelector('[data-bqr-active]')
    return button.matches(':hover') && getComputedStyle(button.querySelector('.bqr-poster-art')).transform !== 'none'
  })
  await page.mouse.move(24, 120)
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-bqr-active] .bqr-poster-art')
    return new DOMMatrixReadOnly(getComputedStyle(image).transform).a === 1
  })

  const revealTop = await page.locator('#process').evaluate(el => el.getBoundingClientRect().top + scrollY)
  await page.evaluate(top => scrollTo(0, top + innerHeight * .62), revealTop)
  await page.waitForFunction(() => {
    const reveal = document.querySelector('#process')
    const media = reveal.querySelector('.bqr-reveal-media')
    return getComputedStyle(reveal).position === 'fixed' && !getComputedStyle(media).clipPath.startsWith('inset(20%')
  })
  await page.evaluate(top => scrollTo(0, top + innerHeight * 1.25), revealTop)
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.bqr-reveal-copy')).opacity) > .99)
  await page.getByRole('link', { name: 'How it works', exact: true }).click()
  for (const label of ['Center logo', 'Classic QR', 'Editable links', 'Photo blend']) {
    const option = page.getByRole('button', { name: label, exact: true })
    await option.click()
    assert.equal(await option.getAttribute('aria-pressed'), 'true')
  }

  await page.getByRole('link', { name: 'Samples', exact: true }).click()
  const cards = page.locator('.bqr-archive-card')
  assert.equal(await cards.count(), 7)
  for (const card of await cards.all()) {
    const name = (await card.getAttribute('aria-label')).slice('View '.length)
    await card.click()
    const dialog = page.getByRole('dialog', { name, exact: true })
    await dialog.getByText('Scan verified').waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await page.waitForURL('**/#/gallery')
    await page.goBack()
    await page.waitForURL('**/#samples')
  }
  await page.getByRole('link', { name: 'Explore the full gallery' }).click()
  await page.getByRole('button', { name: 'Orbit', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'Orbit', exact: true }).getAttribute('aria-pressed'), 'true')
  await page.getByRole('link', { name: 'Artwork credits' }).click()
  assert.equal(await page.locator('.credits li').count(), 44)

  for (const width of [320, 390, 768, 1024, 1440, 1600, 1800, 2150]) {
    await page.setViewportSize({ width, height: Math.max(760, Math.round(width * .625)) })
    await page.goto(origin)
    await page.locator('[data-bqr-active]').waitFor()
    const layout = await page.evaluate(() => {
      const stage = document.querySelector('.bqr-reel-stage').getBoundingClientRect()
      const card = document.querySelector('[data-bqr-active]').getBoundingClientRect()
      return { viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth, center: (card.left + card.width / 2 - stage.left) / stage.width }
    })
    assert.ok(layout.page <= layout.viewport, 'Horizontal overflow at ' + width + 'px')
    assert.ok(Math.abs(layout.center - .5) < .025, 'Reel card off-center at ' + width + 'px')
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin)
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  await menu.click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'FAQ', exact: true }).press('Escape')
  assert.equal(await menu.getAttribute('aria-expanded'), 'false')
  assert.equal(await menu.evaluate(el => el === document.activeElement), true)
  await menu.click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'FAQ', exact: true }).click()
  const question = page.getByRole('button', { name: 'Can I change the destination later?' })
  await question.click()
  assert.equal(await question.getAttribute('aria-expanded'), 'true')
  await page.getByRole('link', { name: 'Back to gallery' }).click()
  await page.getByRole('link', { name: 'BrandQR home' }).click()
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.bqr-reel-controls')).opacity === '1')
  assert.ok(await page.evaluate(() => {
    const stage = document.querySelector('.bqr-reel-stage').getBoundingClientRect()
    const card = document.querySelector('[data-bqr-active]').getBoundingClientRect()
    return Math.abs(card.left + card.width / 2 - stage.left - stage.width / 2) < 3
  }), 'The first card stays centered after returning to the mobile landing page')
  if (screen) await page.screenshot({ path: resolve('preview-mobile.jpg'), type: 'jpeg', quality: 90 })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(origin)
  assert.equal(await page.locator('#process').evaluate(el => el.querySelector('.bqr-reveal-media').style.clipPath), '')
  await page.getByRole('link', { name: 'Create a QR code', exact: true }).first().click()
  await page.waitForURL('**/sign-in?from=studio')
  await page.getByRole('button', { name: 'Sign in with Google' }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Passed the reel, layout, reveal, archive, FAQ, gallery, and signed-out routing checks.')
} finally {
  await browser.close()
}
