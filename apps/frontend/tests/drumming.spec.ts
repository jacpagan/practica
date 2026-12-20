import { test, expect } from '@playwright/test'

const summary = {
  id: 9, validation_status: 'experimental', calibration_status: 'unvalidated',
  candidate_coverage: 0.5, sample_count: 2, missing_count: 1,
}
const session = {
  id: 42, title: 'Single-stroke roll', practice_series: 'Drums',
  can_edit: true, processing_status: 'measurements', duration_seconds: 10,
  recorded_at: '2026-12-20T04:00:00Z', drumming_measurement: summary,
}
const measurement = {
  id: 9, session: 42, bpm: 200, duration_seconds: 10, summary,
  capture_metadata: { algorithm_version: 'candidate-v1' },
  calibration: { status: 'unvalidated' }, strikes: [],
  observations: [
    { t_seconds: 0, hand: 'unknown', x: 0.3, y: 0.4, provenance: 'inferred' },
    { t_seconds: 0.1, hand: 'unknown', x: null, y: null, missing_reason: 'occluded' },
  ],
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'instrument-test'))
  await page.route('**/api/auth/me/', route => route.fulfill({ json: { id: 1, username: 'member' } }))
  await page.route('**/api/sessions/', route => route.fulfill({ json: [session] }))
  await page.route('**/api/sessions/42/', route => route.fulfill({ json: session }))
})

test('measurement session shares the archive and preserves missingness', async ({ page }, testInfo) => {
  await page.route('**/api/drumming-sessions/9/', route => route.fulfill({ json: measurement }))
  await page.goto('/')
  await expect(page.getByText('Experimental', { exact: true })).toBeVisible()
  await page.getByText('Single-stroke roll', { exact: true }).click()
  await expect(page).toHaveURL(/\/sessions\/42$/)
  await expect(page.getByText('Recording not preserved.', { exact: false })).toBeVisible()
  await expect(page.getByText('50.0%', { exact: true })).toBeVisible()
  await expect(page.getByText('1 / 2', { exact: true })).toBeVisible()
  await expect(page.getByText(/Stick height, strike accuracy, symmetry/)).toBeVisible()
  await expect(page.getByRole('slider', { name: /Observation time/ })).toBeVisible()
  await expect(page.locator('video')).toHaveCount(0)
  await expect(page.getByRole('img', { name: /Candidate vertical image coordinates/ }).locator('circle')).toHaveCount(1)
  const screenshotPath = testInfo.outputPath('observation-display.png')
  await page.screenshot({ path: screenshotPath, fullPage: true })
  await testInfo.attach('Synthetic observation display fixture', { path: screenshotPath, contentType: 'image/png' })
  await page.getByRole('button', { name: '← Archive' }).click()
  await expect(page.getByRole('heading', { name: 'Your videos' })).toBeVisible()
})

test('measurement read failure is recoverable without inventing zero values', async ({ page }) => {
  let fail = true
  await page.route('**/api/drumming-sessions/9/', route => fail
    ? route.fulfill({ status: 503, json: { detail: 'Unavailable' } })
    : route.fulfill({ json: { ...measurement, summary: { ...summary, candidate_coverage: null } } }))
  await page.goto('/sessions/42')
  await expect(page.getByRole('alert')).toContainText('Could not load observations')
  fail = false
  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(page.getByText('Unavailable', { exact: true })).toBeVisible()
  await expect(page.getByText('0.0%', { exact: true })).toHaveCount(0)
})

test('feature disable preserves an explanatory owner view and deletion', async ({ page }) => {
  const disabled = { ...session, drumming_measurement: { id: 9, available: false } }
  await page.route('**/api/sessions/42/', route => route.request().method() === 'DELETE'
    ? route.fulfill({ status: 204 }) : route.fulfill({ json: disabled }))
  await page.goto('/sessions/42')
  await expect(page.getByRole('alert')).toContainText('instrument is disabled')
  await expect(page.locator('video')).toHaveCount(0)
  await page.getByRole('button', { name: 'Delete practice', exact: true }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your videos' })).toBeVisible()
})

test('retained recording keeps existing detail actions accessible', async ({ page }) => {
  await page.route('**/api/sessions/42/', route => route.fulfill({ json: {
    ...session, video_file: '/media/example.mov', processing_status: 'ready',
  } }))
  await page.route('**/api/drumming-sessions/9/', route => route.fulfill({ json: measurement }))
  await page.goto('/sessions/42')
  await page.getByRole('button', { name: 'Recording details and sharing' }).click()
  await expect(page.getByRole('button', { name: 'Observations', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Observations', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Image position over time' })).toBeVisible()
})
