import { test } from '@playwright/test'

// WORKLOAD_BENCH=1 npm run test:chrome -- workload --workers=1
if (process.env.WORKLOAD_BENCH)
  test('separate CPU workload stages', async ({ page }) => {
    await page.goto('/bay.html')
    const rows = await page.evaluate(async () => {
      const rendererPath = '/src/renderer.ts',
        drawingPath = '/src/drawing.ts',
        scenePath = '/src/scene.ts'
      const { createRenderer } = (await import(rendererPath)) as typeof import('../../src/renderer')
      const { drawing } = (await import(drawingPath)) as typeof import('../../src/drawing')
      const { createScene } = (await import(scenePath)) as typeof import('../../src/scene')
      const canvas = document.createElement('canvas')
      document.body.replaceChildren(canvas)
      const palette = [0, 0xffffff]
      const gpu = await createRenderer(canvas, { virtualWidth: 384, virtualHeight: 224 }, palette)
      const viewport = { width: 1152, height: 672, x: 0, y: 0, scale: 3, tooLarge: false }
      const store = drawing(384, 224, palette)
      const sheet = store.register('sheet', {
        width: 16,
        height: 16,
        data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
      })
      const rows = []
      for (const workload of ['opaque', 'translucent', 'particles', 'lit', 'combined']) {
        let compose = 0,
          upload = 0,
          submit = 0
        const scene = createScene(store, draw => {
          const start = performance.now()
          const frame = store.compose(draw)
          const composed = performance.now()
          gpu.upload(frame)
          const uploaded = performance.now()
          gpu.draw(viewport)
          compose = composed - start
          upload = uploaded - composed
          submit = performance.now() - uploaded
        })
        const layer = scene.addLayer()
        let full = 0,
          partial = 0,
          outside = 0
        if (workload !== 'particles') {
          for (let i = 0; i < 4096; i++) {
            const x = ((i * 37) % 424) - 20,
              y = ((i * 53) % 264) - 20
            if (x <= -16 || y <= -16 || x >= 384 || y >= 224) outside++
            else if (x < 0 || y < 0 || x + 16 > 384 || y + 16 > 224) partial++
            else full++
            layer.addSprite(sheet, {
              x,
              y,
              opacity: workload === 'translucent' || workload === 'combined' ? 0.48 : 1,
            })
          }
        }
        if (workload === 'lit')
          scene.setLighting({ mode: 'continuous', lights: [{ x: 192, y: 112, radius: 120 }] })
        if (workload === 'particles' || workload === 'combined') {
          const emitter = layer.addEmitter(sheet, {
            x: 188,
            y: 100,
            capacity: 4096,
            lifetime: 10,
            spreadX: 90,
            spreadY: 50,
          })
          emitter.burst(4096)
          scene.update(1)
        }
        const samples: number[][] = []
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame)
          const start = performance.now()
          scene.update(1 / 60)
          const update = performance.now() - start
          scene.draw()
          if (i >= 10) samples.push([update, compose, upload, submit])
        }
        const medians = samples[0].map(
          (_, i) =>
            +samples
              .map(row => row[i])
              .sort((a, b) => a - b)[15]
              .toFixed(2)
        )
        rows.push({ workload, full, partial, outside, medians })
        scene.dispose()
      }
      store.dispose()
      gpu.destroy()
      return rows
    })
    console.log(JSON.stringify(rows))
  })
