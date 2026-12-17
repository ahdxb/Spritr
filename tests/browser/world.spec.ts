import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import { palette } from '../../demo/world-art'

test('fractional parallax shares the same virtual grid at 1× and 4×', async ({ page }) => {
  await page.goto('/world.html?lab')
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Collect star' }).click()
  const camera = page.getByRole('slider', { name: 'Camera' })
  const canvas = page.locator('canvas')
  // Align the canvas with the screenshot grid to exclude CSS layout rounding.
  await page.addStyleTag({ content: 'canvas { position: fixed; left: 0; top: 0; pointer-events: none; }' })
  async function capture(scale: number, position: string) {
    await canvas.evaluate((el, n) => {
      el.style.width = 256 * n + 'px'
      el.style.height = 144 * n + 'px'
    }, scale)
    await camera.fill(position)
    await expect(canvas).toHaveAttribute('width', String(256 * scale))
    const shot = PNG.sync.read(await canvas.screenshot())
    expect([shot.width, shot.height]).toEqual([256 * scale, 144 * scale])
    return shot.data
  }
  for (const rounding of ['nearest', 'floor']) {
    await page.getByLabel('Rounding').selectOption(rounding)
    for (const position of ['1.4', '1.5']) {
      const frame = await capture(1, position)
      const enlarged = await capture(4, position)
      const expected = Buffer.alloc(1024 * 576 * 4)
      for (let y = 0; y < 576; y++) for (let x = 0; x < 1024; x++) {
        const source = ((y >> 2) * 256 + (x >> 2)) * 4
        expected.writeUInt32LE(frame.readUInt32LE(source), (y * 1024 + x) * 4)
      }
      expect(enlarged.equals(expected)).toBe(true)
    }
  }
})

test('Lantern Pass combines scrolling, particles, lighting and display controls', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 800, height: 800 })
  await page.goto('/world.html?lab')
  const canvas = page.locator('canvas')
  const pause = page.getByRole('button', { name: 'Pause' })
  await expect(pause).toBeEnabled()
  await pause.click()
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  await page.getByRole('button', { name: 'Stop smoke' }).click()
  await page.getByRole('button', { name: 'Clear particles' }).click()
  const camera = page.getByRole('slider', { name: 'Camera' })
  await camera.press('Home')
  const capture = async () => PNG.sync.read(await canvas.screenshot())
  const pixels = async () => (await capture()).data
  const { data: continuous, width: sceneWidth, height: sceneHeight } = await capture()
  expect((await pixels()).equals(continuous)).toBe(true)
  if (process.env.WORLD_CAPTURE) await page.screenshot({ path: '/private/tmp/spritr-lantern-pass.png' })
  const light = page.getByLabel('Lighting')
  await light.selectOption('off')
  const off = await pixels()
  if (process.env.WORLD_CAPTURE) await canvas.screenshot({ path: '/private/tmp/spritr-lantern-pass-unlit.png' })
  expect(off.equals(continuous)).toBe(false)
  // With particles cleared, the top half contains only sky, stars and the HUD.
  const skyEnd = sceneWidth * Math.floor(sceneHeight / 2) * 4
  expect(off.subarray(0, skyEnd).equals(continuous.subarray(0, skyEnd))).toBe(true)
  await camera.press('ArrowRight')
  await camera.press('PageUp')
  expect((await pixels()).equals(off)).toBe(false)
  await camera.press('Home')
  expect((await pixels()).equals(off)).toBe(true)
  await page.getByLabel('Rounding').selectOption('floor')
  await camera.press('ArrowRight')
  expect((await pixels()).equals(off)).toBe(false)
  await camera.press('Home')
  await page.getByLabel('Blending').selectOption('strict')
  await light.selectOption('palette')
  const { data: matched, width, height } = await capture()
  const seen = new Set<number>()
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    seen.add(matched.readUIntBE(4 * (y * width + x), 3))
  }
  expect(seen.size).toBeGreaterThan(4)
  expect([...seen].filter(c => c && !palette.includes(c))).toEqual([])
  const display = page.getByLabel('Display')
  await display.selectOption('arcadeCRT')
  expect((await pixels()).equals(matched)).toBe(false)
  await display.selectOption('pixelPerfect')
  expect((await pixels()).equals(matched)).toBe(true)
  await page.getByRole('button', { name: 'Collect star' }).click()
  expect((await pixels()).equals(matched)).toBe(false)
  await page.getByRole('button', { name: 'Clear particles' }).click()
  const newScore = await pixels()
  expect(newScore.equals(matched)).toBe(false)
  await page.getByRole('button', { name: 'Start smoke' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect.poll(async () => (await pixels()).equals(newScore)).toBe(false)
  expect(errors).toEqual([])
})

test('alpha depth can be changed in a simulated phone viewport', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true })
  try {
    await page.goto('/world.html?lab')
    await expect(page.getByLabel('Alpha')).toBeEnabled()
    await page.getByLabel('Alpha').selectOption('1')
    await expect(page).toHaveURL(/alpha=1/)
    await expect(page.getByLabel('Alpha')).toBeEnabled()
    await expect(page.getByLabel('Alpha')).toHaveValue('1')
    for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(size)
      await expect(page.locator('canvas')).toBeInViewport({ ratio: .95 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width)
    }
  } finally {
    await page.close()
  }
})

test('the short runs for one minute, replays and restores a scene after seeking', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto('/world.html')
  const toggle = page.locator('#toggle')
  const time = page.getByRole('slider', { name: 'Story time in seconds' })
  const canvas = page.locator('canvas')
  await expect(toggle).toHaveText('Play')
  await expect(toggle).toBeEnabled()
  await toggle.click()
  await page.clock.fastForward(29000)
  await toggle.click()
  await expect(toggle).toHaveText('Resume')
  await time.fill('29')
  const dark = await canvas.screenshot()
  await time.fill('46')
  expect((await canvas.screenshot()).equals(dark)).toBe(false)
  await time.fill('29')
  expect((await canvas.screenshot()).equals(dark)).toBe(true)
  await toggle.click()
  await page.clock.fastForward(30000)
  await expect(toggle).toHaveText('Pause')
  await page.clock.fastForward(1100)
  await expect(toggle).toHaveText('Replay')
  await expect(page.locator('output')).toHaveText('1:00')
  await toggle.click()
  await expect(toggle).toHaveText('Pause')
  await expect(page.locator('output')).toHaveText('0:00')
  expect(errors).toEqual([])
})
