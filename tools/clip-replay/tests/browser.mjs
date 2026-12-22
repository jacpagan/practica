// Headless QA uses only the generated fixture. Never point this at an owner's clip.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require('@playwright/test')
const [baseURL, syntheticClip] = process.argv.slice(2)
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } })
  const errors = [], requests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => requests.push(request.url()))
  await page.goto(baseURL)
  await page.locator('#file').setInputFiles(syntheticClip)
  await page.waitForFunction(() => document.querySelector('video').readyState >= 2)
  const canvas = page.locator('#overlay')
  const bounds = await canvas.boundingBox()
  for (const [hand, x] of [['left', 40 / 159], ['right', 115 / 159]]) {
    await page.locator('#' + hand).click()
    await canvas.click({ position: { x: bounds.width * x, y: bounds.height * 28 / 95 } })
  }
  await page.locator('#run').click()
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Run saved locally'), { timeout: 60000 })
  assert.match(await page.locator('#left-state').textContent(), /candidate/)
  if (process.env.PRACTICA_SYNTHETIC_SCREENSHOT) await page.screenshot({ path: process.env.PRACTICA_SYNTHETIC_SCREENSHOT, fullPage: true })
  await page.locator('video').evaluate((video) => { video.currentTime = 0.9 })
  await page.waitForFunction(() => document.querySelector('#left-state').textContent.includes('tracking_lost'))
  await page.locator('[data-hand="left"][data-verdict="unclear"]').click()
  await page.waitForFunction(() => document.querySelector('#review-summary').textContent.includes('1 hand/frame checks'))
  await page.locator('#restart').click()
  assert.equal(await page.locator('#results').isHidden(), true)
  assert.equal(errors.length, 0, errors.join('\n'))
  assert.ok(requests.every((url) => url.startsWith(baseURL + '/')), 'No requests may leave loopback')
  console.log('PASS: local import → tip seeds → shared tracker → lost tip → owner review → new run; all browser requests stayed on loopback')
} finally {
  await browser.close()
}
