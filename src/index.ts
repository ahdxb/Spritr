import { displayUniforms, type Display } from './display'
export { displayDefaults, type Display } from './display'
import { policies, type Settings } from './blending'
import { createScene, type Scene } from './scene'
export type { Settings } from './blending'
export type { Scene, Layer, Sprite, Tilemap, Emitter } from './scene'
export type { TilemapData } from './tilemap'
export type { ParticleOptions } from './particles'
export type { Lighting, PointLight } from './lighting'
import { drawing, type Asset, type Grid, type Draw, type FrameDraw } from './drawing'
import { decode, fetchAsset } from './load'
import { resolvePalette, type Mode } from './palette'
export { defaultPalette, type Depth, type Mode } from './palette'
export { measureText, wrapText } from './drawing'
export { primitives, type Primitives } from './primitives'
export { setTile, addPrimitives, type PrimitiveGroup } from './scene'
export type { Asset, Draw, Flip, SpritePaint, PaletteRemap, Grid, Paint } from './drawing'
import { createRenderer } from './renderer'
import { fit, physicalSize, type Resolution } from './viewport'

const ownedCanvases = new WeakSet<HTMLCanvasElement>()

/** A virtual screen with its own palette, assets and WebGPU canvas. */
export type Screen = {
  /** Current canvas bounds and integer scale. A scale of zero means the frame cannot fit. */
  readonly viewport: ReturnType<typeof fit>
  /** Load a palette-compatible PNG for this screen. */
  loadImage(url: string): Promise<Asset<'image'>>
  /** Split a PNG into equal frames numbered from zero in row order. */
  loadSpriteSheet(url: string, grid: Grid): Promise<Asset<'sheet'>>
  /** Load a font descriptor and resolve its image relative to the descriptor URL. */
  loadBitmapFont(url: string): Promise<Asset<'font'>>
  /** Clear to palette index zero and draw one frame synchronously. */
  drawFrame(callback: (draw: Draw) => void): void
  /** Re-present the last frame with a new display preset. */
  setDisplay(options: Display): void
  /** Rounding and blending can change between frames. Alpha depth is fixed at creation. */
  settings: ReturnType<typeof policies>
  /** Create a retained scene sharing this screen's assets and settings. */
  createScene(): Scene
  /** Release all screen resources and make the canvas available for reuse. Safe to repeat. */
  dispose: () => void
}

/** Entry point for creating a Spritr screen. */
export const Spritr = {
  /** Reserve a canvas and initialise WebGPU for the chosen virtual resolution and palette. */
  async create(canvas: HTMLCanvasElement, options: Resolution & Mode & Settings): Promise<Screen> {
    const size = { virtualWidth: options.virtualWidth, virtualHeight: options.virtualHeight }
    for (const [name, value] of Object.entries(size)) {
      if (!Number.isSafeInteger(value) || value < 1) throw RangeError(name + ' must be a positive integer.')
    }
    const settings = policies(options)
    const palette = resolvePalette(options)
    // Reserve before the first await so simultaneous creates cannot race.
    if (ownedCanvases.has(canvas)) throw Error('Canvas already in use by Spritr.')
    ownedCanvases.add(canvas)
    let renderer: Awaited<ReturnType<typeof createRenderer>> | undefined
    try {
      renderer = await createRenderer(canvas, size, palette)
      return attach(canvas, size, palette, renderer, settings)
    } catch (error) {
      ownedCanvases.delete(canvas)
      renderer?.destroy()
      throw error
    }
  },
}

function attach(
  canvas: HTMLCanvasElement, size: Resolution, palette: number[],
  renderer: Awaited<ReturnType<typeof createRenderer>>, settings: ReturnType<typeof policies>,
) {
  const scene = drawing(size.virtualWidth, size.virtualHeight, palette, settings)
  const css = getComputedStyle(canvas)
  const initial = (length: string) => Math.round((parseFloat(length) || 0) * devicePixelRatio)
  let viewport = canvas.getClientRects().length
    ? fit(initial(css.width), initial(css.height), size, renderer.limit)
    : fit(0, 0, size)
  let density: MediaQueryList | undefined
  let disposed = false

  function dispose() {
    if (disposed) return
    disposed = true
    detach()
    ownedCanvases.delete(canvas)
    renderer.destroy()
  }

  function detach() {
    observer.disconnect()
    density?.removeEventListener('change', observe)
    scene.dispose()
  }

  // A hidden canvas may get no observer callback until it becomes visible.
  const observer = new ResizeObserver(([entry]) => {
    const { width, height } = physicalSize(entry, devicePixelRatio)
    viewport = fit(width, height, size, renderer.limit)
    renderer.draw(viewport)
  })
  function observe() {
    density = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)')
    density.addEventListener('change', observe, { once: true })
    observer.disconnect()
    try {
      observer.observe(canvas, { box: 'device-pixel-content-box' })
    } catch {
      observer.observe(canvas)
    }
  }
  try {
    observe()
    renderer.draw(viewport)
  } catch (error) {
    detach()
    throw error
  }
  function present(callback: (draw: FrameDraw) => void) {
    renderer.upload(scene.compose(callback))
    renderer.draw(viewport)
  }
  return {
    get viewport() { return viewport },
    async loadImage(url: string) {
      scene.check()
      return scene.register('image', await decode(url))
    },
    async loadSpriteSheet(url: string, grid: Grid) {
      scene.check()
      return scene.register('sheet', await decode(url), grid)
    },
    async loadBitmapFont(url: string) {
      scene.check()
      const response = await fetchAsset(url)
      const font = await response.json()
      if (!font || typeof font.image !== 'string' || !font.image) throw Error('Missing font image.')
      const atlas = new URL(font.image, response.url).href
      const image = await decode(atlas, atlas + ' (font ' + url + ')')
      return scene.register('font', image, font, font.characters)
    },
    drawFrame(callback: (draw: Draw) => void) { present(callback) },
    setDisplay(options: Display) {
      scene.check()
      renderer.setDisplay(displayUniforms(options))
      renderer.draw(viewport)
    },
    settings,
    createScene() {
      scene.check()
      return createScene(scene, present)
    },
    dispose,
  }
}
