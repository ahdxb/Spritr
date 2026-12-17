// Run with node --expose-gc tests/world-benchmark.mjs on Node 26.
import { registerHooks } from 'node:module'
import { execFileSync } from 'node:child_process'

registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.match(/\/(src|demo)\//) && /^\.\/\w+$/.test(specifier))
      return next(specifier + '.ts', context)
    return next(specifier, context)
  },
})

const { palette } = await import('../demo/world-art.ts')
const { drawing } = await import('../src/drawing.ts')
const { policies } = await import('../src/blending.ts')
const { createScene } = await import('../src/scene.ts')
const width = 256, height = 144

function sheet(store, w, h, color, alpha = 255) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let at = 0; at < data.length; at += 4) data.set([color >> 16, color >> 8 & 255, color & 255, alpha], at)
  return store.register('sheet', { width: w, height: h, data })
}
function measure(draw, frames = 240, warmup = 60) {
  for (let i = 0; i < warmup; i++) draw(i)
  const timings = []
  for (let i = 0; i < frames; i++) {
    const start = performance.now()
    draw(i)
    timings.push(performance.now() - start)
  }
  timings.sort((a,b) => a - b)
  return [.5, .95].map(p => +timings[Math.ceil(p * frames) - 1].toFixed(3)).join(' / ')
}
function buffers() {
  global.gc()
  global.gc()
  return process.memoryUsage().arrayBuffers
}

function tiles() {
  const store = drawing(16, 12, palette)
  const scene = createScene(store, fn => store.compose(fn))
  const layer = scene.addLayer()
  const tiles = sheet(store, 4, 4, palette[5])
  scene.camera.x = scene.camera.y = 5.4
  for (const size of [16, 128, 1024]) {
    const map = layer.addTilemap(tiles, { columns: size, rows: size, tiles: new Uint8Array(size ** 2) }, { x: 0, y: 0 })
    scene.draw()
    console.log('tiles', size ** 2, map.tilesDrawn)
    map.remove()
  }
}

function smokeProbe(alphaBits, strict) {
  const store = drawing(width, height, palette, policies({ alphaBits, quantizeBlending: strict }))
  const scene = createScene(store, fn => store.compose(fn))
  const layer = scene.addLayer()
  const smoke = sheet(store, 8, 8, palette[8], 144)
  const baseline = buffers()
  const emitter = layer.addEmitter(smoke, {
    x: 80, y: 100, capacity: 1024, rate: 240, lifetime: 4, seed: 171,
    velocityX: 11, velocityY: -13, spreadX: 9, spreadY: 7,
  })
  emitter.start()
  const tick = () => { scene.update(1 / 60); scene.draw() }
  for (let i = 0; i < 360; i++) tick()
  const sustained = measure(tick)
  const live = emitter.count
  const active = buffers() - baseline
  emitter.stop()
  emitter.clear()
  const cleared = buffers() - baseline
  const idle = measure(tick)
  emitter.remove()
  console.log('smoke', { alphaBits, strict, live, sustained, idle, arrayBytes: [active, cleared, buffers() - baseline] })
}

function lighting(coverage) {
  const store = drawing(width, height, palette)
  const scene = createScene(store, fn => store.compose(fn))
  const layer = scene.addLayer()
  const tile = sheet(store, 16, 16, palette[10])
  const columns = 16, rows = 9
  const cells = Array.from({ length: columns * rows }, (_, i) => {
    const col = i % columns, row = Math.floor(i / columns)
    if (coverage === 'dense') return col % 3 === 2 ? 0 : -1
    if (coverage === 'sparse' && col === 7 && row >= 2 && row < 7) return 0
    return -1
  })
  const backdrop = sheet(store, 16, 16, palette[7])
  layer.addTilemap(backdrop, { columns, rows, tiles: new Uint8Array(columns * rows) }, { x: 0, y: 0 })
  layer.addTilemap(tile, { columns, rows, tiles: cells, solidTiles: coverage === 'none' ? [] : [0] }, { x: 0, y: 0 })
  console.log('lighting off', coverage, measure(() => scene.draw()))
  for (const mode of ['continuous', 'palette']) {
    for (const count of [1, 4, 8]) {
      const lights = Array.from({ length: count }, (_, i) => ({
        x: 24 + i * 24, y: i % 2 ? 94 : 50, radius: 72, strength: .65,
      }))
      const timing = measure(i => {
        lights[0].x = 24 + i % 11
        scene.setLighting({ ambient: .22, mode, lights })
        scene.draw()
      }, 120)
      console.log('lighting', coverage, mode, count, timing)
    }
  }
}

function shadows() {
  const store = drawing(width, height, palette)
  const scene = createScene(store, fn => store.compose(fn))
  const world = scene.addLayer()
  world.addSprite(sheet(store, width, height, palette[7]), { x: 0, y: 0 })
  const tiles = sheet(store, 1, 1, palette[10])
  const cells = new Int32Array(width * height).fill(-1)
  const map = { columns: width, rows: height, tiles: cells, solidTiles: [0] }
  for (const coverage of ['none', 'empty', 'sparse']) {
    if (coverage === 'sparse')
      for (const [x, y] of [[0, 0], [128, 65], [64, 105], [255, 143]]) cells[y * width + x] = 0
    const walls = coverage === 'none' ? undefined : world.addTilemap(tiles, map, { x: 0, y: 0 })
    for (const count of [1, 4, 16]) {
      const lights = Array.from({ length: count }, (_, i) => ({
        x: 112 + i, y: 72, radius: 200, strength: .02,
      }))
      scene.setLighting({ ambient: .22, mode: 'continuous', lights })
      console.log('shadows', coverage, count, measure(() => scene.draw(), 9, 3))
    }
    walls?.remove()
  }
}

if (process.argv[2] === 'smoke') smokeProbe(Number(process.argv[3]), process.argv[4] === 'strict')
else if (process.argv[2] === 'shadows') shadows()
else {
  tiles()
  for (const alphaBits of [1, 2, 4, 8]) for (const mode of ['free', 'strict']) {
    execFileSync(process.execPath, ['--expose-gc', process.argv[1], 'smoke', String(alphaBits), mode], { stdio: 'inherit' })
  }
  for (const coverage of ['none', 'sparse', 'dense']) lighting(coverage)
}
