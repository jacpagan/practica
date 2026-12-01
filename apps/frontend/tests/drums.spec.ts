import { test, expect } from '@playwright/test'

test('drums opens a private filtered library and starts a tagged recording', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'drums-test'))
  await page.route('**/api/auth/me/', route => route.fulfill({ json: { id: 1, username: 'member' } }))
  await page.route('**/api/sessions/', route => route.fulfill({ json: [
    { id: 1, title: 'Pad warmup', tag_names: ['Drums'], can_edit: true },
    { id: 2, title: 'Paradiddle', practice_series: 'Hand technique', can_edit: true },
    { id: 3, title: 'Piano practice', can_edit: true },
    { id: 4, title: 'Drums from another member', can_edit: false },
  ] }))
  await page.route('**/api/sessions/1/', route => route.fulfill({ json: {
    id: 1, title: 'Pad warmup', tag_names: ['Drums'], processing_status: 'ready', can_edit: true,
  } }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Drums', exact: true }).click()
  await expect(page).toHaveURL(/\/drums$/)
  await expect(page.getByText('Pad warmup')).toBeVisible()
  await expect(page.getByText('Paradiddle')).toBeVisible()
  await expect(page.getByText('Piano practice')).toHaveCount(0)
  await expect(page.getByText('Drums from another member')).toHaveCount(0)
  await page.getByText('Pad warmup').click()
  await expect(page).toHaveURL(/\/sessions\/1$/)
  await page.getByRole('button', { name: 'Back to drums' }).click()
  await expect(page).toHaveURL(/\/drums$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Drums' })).toBeVisible()
  await page.getByRole('button', { name: 'Record drums' }).click()
  await expect(page).toHaveURL(/\/record\?skill=Drums$/)
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page).toHaveURL(/\/drums$/)
})

test('drums requires sign-in', async ({ page }) => {
  await page.goto('/drums')
  await expect(page.getByRole('heading', { name: 'Drums' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /log in/i }).first()).toBeVisible()
})

test('measures two visible tape markers against a known synthetic ruler', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'drums-test'))
  await page.route('**/api/auth/me/', route => route.fulfill({ json: { id: 1, username: 'member' } }))
  await page.route('**/api/sessions/', route => route.fulfill({ json: [] }))
  await page.goto('/drums')
  await page.getByRole('button', { name: 'Try the stick-height test' }).click()
  const clip = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 240
    const ctx = canvas.getContext('2d')!
    const stream = canvas.captureStream(20)
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
    const chunks: BlobPart[] = []
    recorder.ondataavailable = event => chunks.push(event.data)
    const recording = new Promise<Blob>(resolve => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }))
    })
    function draw() {
      ctx.fillStyle = '#202020'
      ctx.fillRect(0, 0, 320, 240)
      ctx.fillStyle = '#ff00bb'
      ctx.fillRect(70, 116, 9, 9)
      ctx.fillStyle = '#00ff00'
      ctx.fillRect(200, 156, 9, 9)
    }
    const interval = setInterval(draw, 50)
    recorder.start()
    draw()
    await new Promise(resolve => setTimeout(resolve, 550))
    recorder.stop()
    const blob = await recording
    clearInterval(interval)
    stream.getTracks().forEach(track => track.stop())
    return Array.from(new Uint8Array(await blob.arrayBuffer()))
  })
  await page.getByLabel('Choose a side-view clip').setInputFiles({
    name: 'calibration.webm', mimeType: 'video/webm', buffer: Buffer.from(clip),
  })
  const overlay = page.locator('[aria-describedby="drum-calibration-instruction"]')
  await expect(overlay).toBeVisible()
  const bounds = (await overlay.boundingBox())!
  await overlay.click({ position: { x: 30, y: bounds.height * 200 / 240 } })
  await overlay.click({ position: { x: 30, y: bounds.height * 100 / 240 } })
  await expect(page.getByText('8.0 cm')).toBeVisible()
  await expect(page.getByText('4.0 cm', { exact: true })).toHaveCount(2)
  await page.locator('video').evaluate(video => (video as HTMLVideoElement).play())
  await expect(page.getByRole('img', { name: 'Estimated stick heights over the past ten seconds' })).toBeVisible()
  await expect(page.getByText(/Playback peaks · Left 8.0 cm · Right 4.0 cm · Difference 4.0 cm/)).toBeVisible()
})
