import { test } from '@playwright/test'

// Optional throughput probe. Includes JS submission and waiting for the queue,
// excludes composing the frame, uploading pixels and browser compositing.
if (process.env.DISPLAY_BENCH) test('display cost by physical size', async ({page}) => {
  await page.goto('/bay.html')
  await page.waitForSelector('p', {state:'hidden'})
  const rows = await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr, displayDefaults } = await import(path) as typeof import('../../src')
    const colors = '/demo/moon-palette.ts'
    const { palette } = await import(colors)
    const canvas = document.createElement('canvas')
    document.body.append(canvas)
    const rows = []
    let queue!: GPUQueue
    const submit = GPUQueue.prototype.submit
    GPUQueue.prototype.submit = function (commands) {
      queue = this
      submit.call(this, commands)
    }
    for (const scale of [1,3,6]) {
      canvas.style.cssText = `width:${256*scale}px;height:${144*scale}px`
      const screen = await Spritr.create(canvas, {virtualWidth:256, virtualHeight:144, colorDepth:4, palette})
      const lagoon = await screen.loadImage('/lagoon.png')
      screen.drawFrame(draw => draw.image(lagoon,0,0))
      if (screen.viewport.scale !== scale) throw Error('Unexpected physical scale')
      const row: Record<string,number> = {scale}
      for (const preset of Object.keys(displayDefaults) as (keyof typeof displayDefaults)[]) {
        const times = []
        for (let batch = 0; batch < 8; batch++) {
          const start = performance.now()
          for (let i = 0; i < 30; i++) screen.setDisplay({preset})
          await queue.onSubmittedWorkDone()
          if (batch) times.push((performance.now()-start)/30)
        }
        row[preset] = +times.sort((a,b)=>a-b)[3].toFixed(3)
      }
      rows.push(row)
      screen.dispose()
    }
    return rows
  })
  console.table(rows)
})
