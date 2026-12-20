import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { encode } from 'fast-png'

test('public loaders report the failed PNG and accept a collected palette', async ({ page }) => {
  const palette = JSON.parse(
    execFileSync(
      process.execPath,
      ['scripts/palette.mjs', '--depth', '4', '--reserve', '0=211d40', 'public/bay.png', 'public/boats.png'],
      { encoding: 'utf8' }
    )
  )
  const png = encode({ width: 2, height: 1, data: new Uint8Array([1, 2, 3, 0, 4, 5, 6, 1]) })
  await page.route('**/bad.png', route => route.fulfill({ contentType: 'image/png', body: Buffer.from(png) }))
  await page.route('**/bad.json', route =>
    route.fulfill({
      json: {
        image: 'bad.png',
        frameWidth: 1,
        frameHeight: 1,
        characters: 'A',
      },
    })
  )
  await page.route('**/metrics.json', route =>
    route.fulfill({
      json: {
        image: 'font.png',
        frameWidth: 10,
        frameHeight: 12,
        characters: 'SUNET BAY',
        advances: [9, 9, 9, 9, 9, 4, 8, 7, 8],
        lineHeight: 14,
      },
    })
  )
  await page.goto('/bay.html')
  const results = await page.evaluate(async palette => {
    const path = '/src/index.ts'
    const { Spritr, measureText, wrapText } = (await import(path)) as typeof import('../../src')
    const canvas = document.createElement('canvas')
    document.body.append(canvas)
    const screen = await Spritr.create(canvas, {
      virtualWidth: 32,
      virtualHeight: 32,
      colorDepth: 4,
      palette,
    })
    const grid = { frameWidth: 24, frameHeight: 24 }
    const results = await Promise.allSettled([
      screen.loadImage('/bay.png'),
      screen.loadSpriteSheet('/boats.png', grid),
      screen.loadImage('/bad.png'),
      screen.loadSpriteSheet('/bad.png', { frameWidth: 1, frameHeight: 1 }),
      screen.loadBitmapFont('/bad.json'),
    ])
    const font = await screen.loadBitmapFont('/font.json')
    const metrics = measureText(font, 'BAY')
    const custom = await screen.loadBitmapFont('/metrics.json')
    const wrapped = wrapText(custom, 'BAY A Y', 23)
    const dialogue = measureText(custom, wrapped)
    screen.dispose()
    return {
      dialogue,
      wrapped,
      metrics,
      errors: results.map(r =>
        r.status === 'fulfilled' ? null : [r.reason.message, r.reason.cause?.message]
      ),
    }
  }, palette)
  expect(results.wrapped).toBe('BAY\nA Y')
  expect(results.dialogue).toEqual({ width: 23, height: 28 })
  expect(results.metrics).toEqual({ width: 30, height: 12 })
  expect(results.errors.slice(0, 2)).toEqual([null, null])
  for (const error of results.errors.slice(2)) {
    expect(error?.[0]).toMatch(/bad.png.*pixel 1 \(1, 0\), RGBA\(4, 5, 6, 1\), 4-bit/)
    expect(error?.[1]).toContain('pixel 1')
  }
  expect(results.errors[4]?.[0]).toContain('bad.json')
})

test('terrain, remapped sprites, labels and primitives magnify as one frame', async ({ page }) => {
  const pixels = new Uint8Array([
    255, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0,
  ])
  await page.route('**/shape.png', route =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(encode({ width: 3, height: 2, data: pixels })),
    })
  )
  await page.route('**/shape.json', route =>
    route.fulfill({
      json: {
        image: 'shape.png',
        frameWidth: 3,
        frameHeight: 2,
        characters: 'A',
        advances: [4],
        lineHeight: 3,
      },
    })
  )
  await page.goto('/bay.html')
  const frames = await page.evaluate(async () => {
    const path = '/src/index.ts'
    const { Spritr, setTile, measureText, primitives, addPrimitives } = (await import(
      path
    )) as typeof import('../../src')
    const frames = []
    for (const scale of [1, 4]) {
      const canvas = document.createElement('canvas')
      canvas.style.cssText = 'width:' + 12 * scale + 'px;height:' + 8 * scale + 'px'
      document.body.append(canvas)
      const screen = await Spritr.create(canvas, {
        virtualWidth: 12,
        virtualHeight: 8,
        colorDepth: 1,
        palette: 'default',
      })
      const sheet = await screen.loadSpriteSheet('/shape.png', { frameWidth: 3, frameHeight: 2 })
      const font = await screen.loadBitmapFont('/shape.json')
      const pose = { anchorX: 1, anchorY: 3, quarterTurns: 1, remap: { 1: 0 } } as const
      const x = (12 - measureText(font, 'AA').width) / 2
      const scene = screen.createScene()
      const layer = scene.addLayer()
      const map = layer.addTilemap(sheet, { columns: 1, rows: 1, tiles: [-1] }, { x: 0, y: 0 })
      const shapes = addPrimitives(layer, { x: 0, y: 0 })
      shapes.fillRect(8, 1, 2, 3, 1)
      shapes.rect(-1, 2, 5, 3, 1)
      shapes.pixel(11, 0, 1)
      shapes.line(4, 0, 6, 2, 1)
      layer.addSprite(sheet, { x: 8.5, y: 4, ...pose })
      layer.addText(font, 'AA', { x, y: 5 })
      const read = document.createElement('canvas').getContext('2d')!
      read.canvas.width = 12 * scale
      read.canvas.height = 8 * scale
      function capture() {
        read.drawImage(canvas, 0, 0)
        return Array.from(read.getImageData(0, 0, 12 * scale, 8 * scale).data).filter((_, i) => i % 4 === 0)
      }
      setTile(map, 0, 0, 0)
      scene.draw()
      const retained = capture()
      screen.drawFrame(d => {
        d.sprite(sheet, 0, 0, 0)
        const p = primitives(d)
        p.fillRect(8, 1, 2, 3, 1)
        p.rect(-1, 2, 5, 3, 1)
        p.pixel(11, 0, 1)
        p.line(4, 0, 6, 2, 1)
        d.sprite(sheet, 0, 8.5, 4, pose)
        d.text(font, 'AA', x, 5)
      })
      frames.push({ retained, direct: capture() })
      screen.dispose()
    }
    return frames
  })
  for (const frame of frames) expect(frame.retained).toEqual(frame.direct)
  expect(frames[0].direct.filter(Boolean)).toHaveLength(25)
  expect(frames[1].direct).toEqual(
    Array.from(
      { length: 48 * 32 },
      (_, i) => frames[0].direct[Math.floor(i / 192) * 12 + Math.floor((i % 48) / 4)]
    )
  )
})
