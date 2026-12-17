import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/bay.html')
  await expect(page.locator('p')).toBeHidden()
})

test('one owner per canvas, including during startup, with reuse after failure and disposal', async ({ page }) => {
  const errors = await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr } = await import(path) as typeof import('../../src')
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:320px;height:180px'
    document.body.append(canvas)
    const options = { virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: 'default' } as const
    const attempt = (virtualWidth = 320) => Spritr.create(canvas, { ...options, virtualWidth })
      .then(screen => { screen.dispose(); return 'accepted' }, error => String(error))

    const failedStart = await attempt(1_000_000)
    const starting = Spritr.create(canvas, options)
    const concurrent = await attempt()
    const first = await starting
    const duplicate = await attempt()
    first.drawFrame(() => {})
    first.dispose()
    const second = await Spritr.create(canvas, options)
    first.dispose()
    second.drawFrame(() => {})
    second.dispose()
    return { failedStart, concurrent, duplicate }
  })
  expect(errors.failedStart).toContain('WebGPU dimension exceeds')
  expect(errors.concurrent).toContain('already in use')
  expect(errors.duplicate).toContain('already in use')
})

test('oversized resize suspends display and restores the image without an uncaught error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const canvas = page.locator('canvas')
  await canvas.evaluate(el => { el.style.cssText = 'position:fixed;inset:0;width:320px;height:180px' })
  await expect(page.locator('output')).toContainText('320×180 px · 1×')
  const before = await canvas.screenshot()
  await canvas.evaluate(el => { el.style.width = '100000px' })
  await expect(page.locator('output')).toContainText('100000×180 px · 0×')
  await expect(page.locator('p')).toContainText('Canvas too large')
  await canvas.evaluate(el => { el.style.width = '320px' })
  await expect(page.locator('p')).toBeHidden()
  expect(await canvas.screenshot()).toEqual(before)
  expect(errors).toEqual([])
})

test('an async drawing callback produces only the synchronous API error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const message = await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr } = await import(path) as typeof import('../../src')
    const screen = await Spritr.create(document.createElement('canvas'), {
      virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: 'default',
    })
    const image = await screen.loadImage('/bay.png')
    let caught = ''
    try {
      screen.drawFrame(async draw => {
        await Promise.resolve()
        draw.image(image, 0, 0)
      })
    } catch (error) { caught = String(error) }
    // Allow a rejected callback promise to surface as a browser error.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    screen.drawFrame(draw => draw.image(image, 0, 0))
    screen.dispose()
    return caught
  })
  expect(message).toContain('requires a synchronous callback')
  expect(errors).toEqual([])
})
