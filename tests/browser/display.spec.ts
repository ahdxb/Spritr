import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import { displayDefaults } from '../../src/display'

test('live styles, paused tuning, comparison, reset and resize', async ({page}) => {
  await page.setViewportSize({width:1200,height:840})
  await page.goto('/')
  const select = page.locator('#preset')
  const canvas = page.locator('canvas')
  const photo = async () => PNG.sync.read(await canvas.screenshot()).data
  await page.locator('#play').click()
  await select.selectOption('arcadeCRT')
  await expect(page.locator('#play')).toHaveText('Pause')
  await page.locator('#play').click()
  await select.selectOption('pixelPerfect')
  const original = await photo()
  const seen = [original]
  for (const [preset,defaults] of Object.entries(displayDefaults).slice(1)) {
    await select.selectOption(preset)
    const initial = await photo()
    expect(seen.some(data => data.equals(initial))).toBe(false)
    seen.push(initial)
    if (process.env.DISPLAY_CAPTURE) await page.screenshot({path:'/private/tmp/spritr-'+preset+'.png'})
    const sliders = page.getByRole('slider')
    await expect(sliders).toHaveCount(Object.keys(defaults).length)
    for (const slider of await sliders.all()) {
      await slider.press('Home')
      expect((await photo()).equals(initial)).toBe(false)
      await page.locator('#compare').click()
      expect((await photo()).equals(original)).toBe(true)
      await page.locator('#compare').click()
      expect((await photo()).equals(initial)).toBe(false)
      await page.locator('#reset').click()
      expect((await photo()).equals(initial)).toBe(true)
    }
    await canvas.evaluate(c => c.style.width = '256px')
    await expect(page.locator('#display-note')).toContainText('1×')
    if (process.env.DISPLAY_CAPTURE) await canvas.screenshot({path:'/private/tmp/spritr-small-'+preset+'.png'})
    await canvas.evaluate(c => c.style.width = '')
    await expect(page.locator('#display-note')).toContainText('Pause')
    expect((await photo()).equals(initial)).toBe(true)
  }
  await select.selectOption('pixelPerfect')
  expect((await photo()).equals(original)).toBe(true)
})

test('direct drawing retains a single upload across display changes and suspension', async ({page}) => {
  await page.goto('/bay.html')
  await expect(page.locator('p')).toBeHidden()
  await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr } = await import(path) as typeof import('../../src')
    const canvas = document.createElement('canvas')
    canvas.id = 'still'
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:650px;height:370px;z-index:20'
    document.body.append(canvas)
    const screen = await Spritr.create(canvas,{virtualWidth:320,virtualHeight:180,colorDepth:4,palette:'default'})
    const image = await screen.loadImage('/bay.png')
    screen.drawFrame(draw => draw.image(image,0,0))
    image.dispose()
    Object.assign(window, {stillScreen:screen})
  })
  const canvas = page.locator('#still')
  const original = await canvas.screenshot()
  const set = (preset:string) => page.evaluate(preset => (window as any).stillScreen.setDisplay({preset}),preset)
  await set('greenPhosphor')
  const green = await canvas.screenshot()
  expect(green.equals(original)).toBe(false)
  expect(PNG.sync.read(green).data.readUIntBE(0,3)).toBe(0)
  await canvas.evaluate(c => c.style.width = '200px')
  await expect.poll(() => canvas.evaluate((c:HTMLCanvasElement) => c.width)).toBe(200)
  await canvas.evaluate(c => c.style.width = '650px')
  expect((await canvas.screenshot()).equals(green)).toBe(true)
  await set('pixelPerfect')
  expect((await canvas.screenshot()).equals(original)).toBe(true)
  await page.evaluate(() => (window as any).stillScreen.dispose())
})

test.describe('touch display panel', () => {
  test.use({hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3})
  test('tune and compare after rotation', async ({page}) => {
    await page.goto('/')
    await page.locator('#play').tap()
    await page.locator('#play').tap()
    await page.locator('#preset').selectOption('arcadeCRT')
    for (const size of [{width:390,height:844},{width:844,height:390}]) {
      await page.setViewportSize(size)
      await page.getByRole('slider',{name:'Glow'}).tap()
      await page.locator('#compare').tap()
      await expect(page.locator('#compare')).toHaveAttribute('aria-pressed','true')
      await expect(page.locator('canvas')).toBeInViewport({ratio:0.99})
      await page.locator('#reset').tap()
      await expect(page.locator('#play')).toHaveText('Resume')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(size.width)
    }
  })
})
