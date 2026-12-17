import { expect, test } from '@playwright/test'
import { palette } from '../../demo/moon-palette'
import { PNG } from 'pngjs'

test('play, catch, pause and independently compare rendering policies', async ({page})=>{
  await page.setViewportSize({width:1100,height:840})
  await page.goto('/')
  const canvas = page.locator('canvas')
  await page.locator('#play').click()
  await expect(page.locator('output')).toContainText('1 / 12')
  await page.keyboard.press('Space')
  await expect(page.locator('p')).toHaveText('Paused')
  const photo = async()=>PNG.sync.read(await canvas.screenshot()).data
  const first = await photo()
  expect((await photo()).equals(first)).toBe(true)
  await page.locator('#snap').click()
  const floor = await photo()
  expect(floor.equals(first)).toBe(false)
  await page.locator('#mix').click()
  const strict = await photo()
  expect(strict.equals(floor)).toBe(false)
  await page.locator('#snap').click()
  expect((await photo()).equals(strict)).toBe(false)
  await page.locator('#mix').click()
  expect((await photo()).equals(first)).toBe(true)
  await page.keyboard.press('Space')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(350)
  await page.keyboard.up('ArrowLeft')
  await expect(page.locator('p')).toBeHidden()
  if (process.env.CAPTURE) await page.screenshot({path:'docs/screenshots/moonwake.png'})
})

test.describe('simulated touch',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3})
  test('steer, pause and rotate',async({page})=>{
    await page.goto('/')
    await expect(page.locator('#play')).toBeEnabled()
    await page.locator('#right').tap()
    await expect(page.locator('#play')).toHaveText('Pause')
    await page.locator('#play').tap()

    await page.locator('#mix').tap()
    await expect(page.locator('#mix')).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('p')).toHaveText('Paused')
    // Sample the composited page at device resolution. Stay inside the sky,
    // clear of the pause overlay, canvas border and integer-scale bars.
    async function checkSky() {
      const canvas = page.locator('canvas')
      await expect.poll(()=>canvas.evaluate((c:HTMLCanvasElement)=>Math.abs(c.width-c.getBoundingClientRect().width*devicePixelRatio))).toBeLessThanOrEqual(1)
      const box = (await canvas.boundingBox())!
      const {width,height} = await canvas.evaluate((c:HTMLCanvasElement)=>({width:c.width,height:c.height}))
      const scale = Math.floor(Math.min(width/256,height/144))
      expect(scale).toBeGreaterThan(0)
      const left = Math.round(box.x*3)+Math.floor((width-256*scale)/2)
      const top = Math.round(box.y*3)+Math.floor((height-144*scale)/2)
      const shot = PNG.sync.read(await page.screenshot({scale:'device'}))
      let outside = 0
      for(let y=top+2*scale;y<top+38*scale;y++) {
        for(let x=left+6*scale;x<left+250*scale;x++) {
          const rgb = shot.data.readUIntBE(4*(y*shot.width+x),3)
          if (!palette.includes(rgb)) outside++
        }
      }
      expect(outside).toBe(0)
    }
    await checkSky()
    await page.setViewportSize({width:844,height:390})
    await checkSky()
    await expect(page.locator('#left')).toBeInViewport()
    await expect(page.locator('canvas')).toBeInViewport()
  })
})
