import { test, expect, type Page } from '@playwright/test'
import { PNG } from 'pngjs'
import { readFileSync } from 'node:fs'
import { reference } from '../reference'

const pixels = (name: string) => PNG.sync.read(readFileSync('public/' + name + '.png')).data
const source = reference(pixels('boats'), pixels('font'))
async function check(page: Page, width: number, height: number) {
  const scale = Math.floor(Math.min(width / 320, height / 180))
  await expect(page.locator('output')).toHaveText(`320×180 → ${width}×${height} px · ${scale}×`)
  const png = PNG.sync.read(await page.locator('canvas').screenshot())
  expect([png.width, png.height]).toEqual([width, height])
  const left = Math.floor((width - scale * 320) / 2)
  const top = Math.floor((height - scale * 180) / 2)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = Math.floor((x - left) / scale)
      const v = Math.floor((y - top) / scale)
      const inside = u >= 0 && u < 320 && v >= 0 && v < 180
      for (let c = 0; c < 3; c++) {
        const expected = inside ? source[4 * (v * 320 + u) + c] : 0
        const actual = png.data[4 * (y * width + x) + c]
        if (actual !== expected) throw Error(`At ${x},${y} channel ${c} expected ${expected}, got ${actual}`)
      }
    }
  }
}

test('exact fit, odd bars, too small and automatic recovery', async ({ page }) => {
  await page.goto('/bay.html')
  await expect(page.locator('p')).toBeHidden()
  await page.addStyleTag({ content: 'canvas { position: fixed; place-self: start; inset: 0 auto auto 0; margin: 0 } p { visibility: hidden }' })
  for (const [w, h] of [[320,180],[963,547],[820,360],[319,200],[800,179],[640,360]]) {
    await page.locator('canvas').evaluate((canvas, [w,h]) => {
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
    }, [w,h])
    await check(page, w, h)
  }
})

for (const [width,height,dpr] of [[390,844,3],[820,1180,2]]) {
  test.describe('simulated ' + width, () => {
    test.use({ deviceScaleFactor: dpr, viewport: { width, height } })
    test('A/B at both viewport sizes', async ({page}) => {
      await page.goto('/tests/safari.html?viewport')
      await expect(page.locator('pre')).toContainText('PASS all 10 palettes', {timeout:15000})
      await page.setViewportSize({width:height,height:width})
      await page.reload()
      await expect(page.locator('pre')).toContainText('PASS all 10 palettes', {timeout:15000})
    })
    test('portrait, landscape, small and restore', async ({ page }) => {
      await page.goto('/bay.html')
      await expect(page.locator('p')).toBeHidden()
      for (const viewport of [{ width, height }, { width: height, height: width }]) {
        await page.setViewportSize(viewport)
        const box = await page.locator('canvas').boundingBox()
        await check(page, Math.round(box!.width * dpr), Math.round(box!.height * dpr))
      }
      await page.getByText('Small canvas').click()
      await expect(page.locator('p')).toBeVisible()
      await page.getByText('Restore canvas', { exact: true }).click()
      await expect(page.locator('p')).toBeHidden()
    })
  })
}
test('missing WebGPU shows a useful error', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await page.goto('/bay.html')
  await expect(page.locator('p')).toContainText('WebGPU is unavailable')
})

test('Safari verification page also passes in Chrome', async ({ page }) => {
  await page.goto('/tests/safari.html')
  await expect(page.locator('pre')).toContainText('PASS all 10 palettes')
})

test('no adapter is reported separately', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', {
    value: { requestAdapter: async () => null },
  }))
  await page.goto('/bay.html')
  await expect(page.locator('p')).toContainText('compatible graphics adapter')
})

test('asset failures, disposal and GPU cleanup', async ({ page }) => {
  await page.route("**/missing.png", route => route.fulfill({ status: 404 }))
  await page.goto('/bay.html')
  await expect(page.locator('p')).toBeHidden()
  const result = await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr } = await import(path) as typeof import('../../src')
    const destroyed: string[] = []
    const texture = GPUTexture.prototype.destroy
    const device = GPUDevice.prototype.destroy
    GPUTexture.prototype.destroy = function () {
      destroyed.push(this.format)
      texture.call(this)
    }
    GPUDevice.prototype.destroy = function () {
      destroyed.push('device')
      device.call(this)
    }
    const screen = await Spritr.create(document.createElement('canvas'), {
      virtualWidth: 320, virtualHeight: 180, colorDepth: 4, palette: 'default',
    })
    const sheet = await screen.loadSpriteSheet('/boats.png', { frameWidth: 24, frameHeight: 24 })
    sheet.dispose()
    const errors: string[] = []
    try { screen.drawFrame(d => d.sprite(sheet,0,0,0)) } catch (e) { errors.push(String(e)) }
    try { await screen.loadImage('/missing.png') } catch (e) { errors.push(String(e)) }
    const pending = screen.loadBitmapFont('/font.json')
    screen.dispose()
    screen.dispose()
    try { await pending } catch (e) { errors.push(String(e)) }
    try { screen.drawFrame(()=>{}) } catch (e) { errors.push(String(e)) }
    return { errors, destroyed }
  })
  expect(result.errors).toEqual([expect.stringContaining('disposed'),expect.stringContaining('404'),
    expect.stringContaining('disposed'),expect.stringContaining('disposed')])
  expect(result.destroyed).toEqual(['r32uint','rgba8unorm','device'])
})
