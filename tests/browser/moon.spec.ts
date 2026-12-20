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

for (const [width,height,dpr] of [[390,844,3],[820,1180,2]]) test.describe('simulated touch '+width,()=>{
  test.use({hasTouch:true,viewport:{width,height},deviceScaleFactor:dpr})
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
      // Rotation can update the layout, backing store and visual viewport on different frames.
      await expect.poll(()=>canvas.evaluate((c:HTMLCanvasElement)=>{
        const box = c.getBoundingClientRect()
        return Math.max(Math.abs(c.width-box.width*devicePixelRatio),
          Math.abs(c.height-box.height*devicePixelRatio))
      })).toBeLessThanOrEqual(1)
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const {width,height,leftEdge,topEdge} = await canvas.evaluate((c:HTMLCanvasElement)=>{
        const box = c.getBoundingClientRect()
        return {width:c.width,height:c.height,leftEdge:box.left,topEdge:box.top}
      })
      const scale = Math.floor(Math.min(width/256,height/144))
      expect(scale).toBeGreaterThan(0)
      const left = Math.round(leftEdge*dpr)+Math.floor((width-256*scale)/2)
      const top = Math.round(topEdge*dpr)+Math.floor((height-144*scale)/2)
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
    await page.setViewportSize({width:height,height:width})
    await checkSky()
    await expect(page.locator('#left')).toBeInViewport()
    await expect(page.locator('canvas')).toBeInViewport()
    await page.locator('#play').tap()
    await page.locator('#left').tap()
    await expect(page.locator('#play')).toHaveText('Pause')
  })
})

test('finish a round, replay and report frame intervals',async({page})=>{
  test.setTimeout(60000)
  // Centre all drops. Two stars per mine means defeat after six catches.
  await page.addInitScript(()=>{ Math.random = ()=>.5 })
  await page.goto('/')
  await page.locator('#play').click()
  for (const mode of ['free','strict']) {
    if (mode==='strict') await page.locator('#mix').click()
    const times = await page.evaluate(async()=>{
      const intervals: number[] = []
      let last = await new Promise<number>(requestAnimationFrame)
      for (let i=0;i<120;i++) {
        const now = await new Promise<number>(requestAnimationFrame)
        intervals.push(now-last)
        last = now
      }
      return intervals.sort((a,b)=>a-b)
    })
    console.log(mode, 'rAF ms median/p95/max', times[59], times[113], times[119])
  }
  await expect(page.locator('#play')).toHaveText('Replay',{timeout:30000})
  await expect(page.locator('output')).toContainText('6 / 12')
  await expect(page.locator('p')).toHaveText('Out of lives')
  await page.locator('#play').click()
  await expect(page.locator('output')).toContainText('0 / 12')
  await expect(page.locator('strong')).toHaveText('♥♥♥')
  await expect(page.locator('#play')).toHaveText('Pause')
})
