import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'

const guide = '/docs/guide/play.html'

async function open(page: Page, chapter: number) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(guide + '?chapter=' + chapter)
  await expect(page.locator('fieldset')).toBeEnabled()
  await expect(page.locator('#status')).toBeHidden()
  return { errors, shot: () => page.locator('canvas').screenshot() }
}

const exercises: Array<[number, string, (page: Page) => Promise<unknown>]> = [
  [1, 'snaps the star under each rounding mode', page => page.getByLabel('Rounding').selectOption('floor')],
  [2, 'moves the keeper', page => page.getByLabel('Keeper x').fill('84')],
  [3, 'changes the lantern glass', page => page.getByLabel('Lantern glass').selectOption('cool')],
  [4, 'advances the walk cycle', async page => {
    await page.getByLabel('Walk time (seconds)').fill('0.3')
    await expect(page.locator('output')).toHaveText('Frame 4')
  }],
  [5, 'applies the four scroll rates and changes the actual near layer with its readout', async page => {
    await page.getByLabel('Camera x').fill('30')
    await expect(page.locator('output')).toHaveText('0.00 / 10.00 / 15.00 / 30.00 px before snapping')
    const canvas = page.locator('canvas')
    const half = await canvas.screenshot()
    await page.getByLabel('Near ridge factor').selectOption('1')
    await expect(page.locator('output')).toHaveText('0.00 / 10.00 / 18.00 / 30.00 px before snapping')
    expect((await canvas.screenshot()).equals(half)).toBe(false)
  }],
  [6, 'draws fewer cells at the map edge', async page => {
    const count = page.locator('output')
    const initial = parseInt(await count.innerText(), 10)
    await page.getByLabel('Camera x').fill('1500')
    expect(parseInt(await count.innerText(), 10)).toBeLessThan(initial)
  }],
  [7, 'changes translucent blends', page => page.getByRole('combobox', { name: 'Blending' }).selectOption('strict')],
  [8, 'steps and clears live particles', async page => {
    await page.getByRole('button', { name: 'Catch star' }).click()
    await expect(page.locator('output')).toHaveText('36 smoke · 32 sparks')
    await page.getByRole('button', { name: 'Advance 0.5 s' }).click()
    await expect(page.locator('output')).toHaveText('54 smoke · 32 sparks')
    await page.getByRole('button', { name: 'Stop smoke' }).click()
    await page.getByRole('button', { name: 'Clear particles' }).click()
    await expect(page.locator('output')).toHaveText('0 smoke · 0 sparks')
  }],
  [9, 'moves the lantern to the other side of the wall', page => page.getByLabel('Lantern x').fill('200')],
  [10, 'changes and tunes the presentation of a stored frame', async page => {
    const glow = page.getByLabel('Arcade CRT glow')
    await expect(glow).toBeDisabled()
    await page.getByLabel('Display preset').selectOption('arcadeCRT')
    const canvas = page.locator('canvas')
    const defaultCRT = await canvas.screenshot()
    await glow.fill('0.2')
    expect((await canvas.screenshot()).equals(defaultCRT)).toBe(false)
  }],
  [11, 'removes the keeper and retains the final frame on release', async page => {
    await page.getByRole('button', { name: 'Remove keeper' }).click()
    const canvas = page.locator('canvas')
    const frame = await canvas.screenshot()
    await page.getByRole('button', { name: 'Release scene' }).click()
    await expect(page.locator('output')).toContainText('The last frame is still on screen')
    expect((await canvas.screenshot()).equals(frame)).toBe(true)
  }],
]
for (const [chapter, behavior, change] of exercises) {
  test('guide chapter ' + chapter + ' ' + behavior, async ({ page }) => {
    const { errors, shot } = await open(page, chapter)
    const initial = await shot()
    const { data } = PNG.sync.read(initial)
    expect(data.some((value, i) => i % 4 !== 3 && value > 100)).toBe(true)
    await change(page)
    expect((await shot()).equals(initial)).toBe(false)
    if (chapter === 10) {
      await page.getByLabel('Display preset').selectOption('pixelPerfect')
      expect((await shot()).equals(initial)).toBe(true)
    }
    expect(errors).toEqual([])
  })
}

test('guide chapter 12 seeks deterministically and replays the complete short', async ({ page }) => {
  await page.clock.install()
  const { errors, shot } = await open(page, 12)
  const opening = await shot()
  const seek = page.getByRole('slider', { name: 'Story time in seconds' })
  await seek.fill('29')
  const darkness = await shot()
  await seek.fill('46')
  expect((await shot()).equals(darkness)).toBe(false)
  await seek.fill('29')
  expect((await shot()).equals(darkness)).toBe(true)
  await seek.fill('0')
  expect((await shot()).equals(opening)).toBe(true)
  await seek.fill('60')
  await expect(page.locator('output')).toHaveText('1:00')
  await page.getByRole('button', { name: 'Replay' }).click()
  await expect(page.locator('output')).toHaveText('0:00')
  await page.clock.fastForward(60_100)
  await expect(page.getByRole('button', { name: 'Replay' })).toBeVisible()
  expect(errors).toEqual([])
})

test('guide chapter picker fits and navigates in a simulated phone viewport', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true })
  try {
    const { errors } = await open(page, 1)
    await page.getByLabel('Chapter', { exact: true }).selectOption('12')
    await page.getByRole('button', { name: 'Open', exact: true }).click()
    await expect(page.getByRole('heading')).toHaveText('Building Lantern Pass from scratch')
    await expect(page.locator('fieldset')).toBeEnabled()
    await expect(page.locator('canvas')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    expect(errors).toEqual([])
  } finally {
    await page.close()
  }
})
