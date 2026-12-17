import { mixer, policies } from './blending'
import type { TileGrid } from './tilemap'
import { lightSampler, type LightingState, type Occluder, type ShadowGrid } from './lighting'
/** Positive frame dimensions in pixels. Frames must divide the PNG exactly. */
export interface Grid { frameWidth: number; frameHeight: number }
/** Opacity from 0 to 1, multiplied by PNG alpha. Defaults to 1. */
export interface Paint { opacity?: number }
/** Optional reflection within the frame. Both axes default to false. */
export interface Flip extends Paint { flipX?: boolean; flipY?: boolean }
/** Screen-owned handle. Dispose it when finished. Retained objects keep their own references. */
export interface Asset<K extends string> { readonly kind: K; dispose(): void }
type Picture = Asset<'image'>
type Sheet = Asset<'sheet'>
type Font = Asset<'font'>
/** Direct drawing commands, valid only inside the synchronous drawFrame callback. */
export interface Draw {
  /** Draw a complete image at its top-left corner in virtual pixels. */
  image(image: Picture, x: number, y: number, flip?: Flip): void
  /** Draw a zero-based sheet frame in virtual pixels. */
  sprite(sheet: Sheet, frame: number, x: number, y: number, flip?: Flip): void
  /** Draw bitmap text at the supplied virtual coordinates. */
  text(font: Font, value: string, x: number, y: number, paint?: Paint): void
}
export interface FrameDraw extends Draw {
  tilemap(sheet: Sheet, grid: TileGrid, x: number, y: number, paint: Paint): number
  blocker(sheet: Sheet, grid: ShadowGrid, x: number, y: number): void
  setLit(lit: boolean): void
  light(state: LightingState, camera: { x: number; y: number }): void
}

export function snap(value: number, mode: 'nearest' | 'floor') {
  if (!Number.isFinite(value)) throw RangeError('Expected a finite coordinate.')
  return mode === 'floor' ? Math.floor(value) : Math.round(value)
}

interface Raster extends Grid {
  width: number
  height: number
  pixels: Int32Array
  glyphs?: Map<string, number>
}

export function drawing(width: number, height: number, palette: number[], settings = policies({})) {
  const indices = new Map<number, number>()
  palette.forEach((color, index) => {
    if (!indices.has(color)) indices.set(color, index)
  })
  const blend = mixer(palette, indices, settings.alphaBits)
  const assets = new Map<Asset<string>, Raster>()
  const cleanups = new Set<() => void>()
  let buffer = new Uint32Array(width * height)
  let closed = false
  let active = false
  function check() {
    if (closed) throw Error('Spritr has been disposed.')
  }

  function register<K extends string>(kind: K, image: ImageData, grid: Grid = {
    frameWidth: image.width, frameHeight: image.height,
  }, characters?: string): Asset<K> {
    check()
    const { width, height, data } = image
    const { frameWidth, frameHeight } = grid
    if (![frameWidth, frameHeight].every(n => Number.isInteger(n) && n > 0)
        || width % frameWidth || height % frameHeight) throw RangeError('Invalid frame grid.')
    let glyphs: Map<string, number> | undefined
    if (kind === 'font') {
      if (typeof characters !== 'string' || !characters) throw Error('Missing font characters.')
      glyphs = new Map(Array.from(characters, (ch, i) => [ch, i]))
      if (glyphs.size !== Array.from(characters).length || glyphs.size > width * height / frameWidth / frameHeight)
        throw Error('Invalid font characters.')
    }
    const pixels = new Int32Array(width * height)
    for (let i = 0; i < pixels.length; i++) {
      const j = i * 4
      const alpha = data[j+3]
      if (!alpha) { pixels[i] = -1; continue }
      const rgb = data[j] << 16 | data[j+1] << 8 | data[j+2]
      const index = indices.get(rgb)
      if (index === undefined) throw Error('Colour outside palette at pixel ' + i)
      pixels[i] = index | alpha << 16
    }
    return own(kind, { width, height, pixels, frameWidth, frameHeight, glyphs })
  }

  // Each owner gets a separate handle to the same raster.
  function own<K extends string>(kind: K, raster: Raster): Asset<K> {
    const handle = Object.freeze({ kind, dispose() { assets.delete(handle) } })
    assets.set(handle, raster)
    return handle
  }

  function retain<K extends string>(asset: Asset<K>, kind: K) {
    check()
    const raster = assets.get(asset)
    if (!raster || asset.kind !== kind) throw Error('Invalid or disposed ' + kind)
    return { handle: own(kind, raster), count: raster.pixels.length / raster.frameWidth / raster.frameHeight }
  }

  // Clip once at the snapped map origin. Every cell shares that projection.
  function drawTiles(
    r: Raster, { columns, rows, cells }: TileGrid, x: number, y: number, paint: Paint,
    blit: (r: Raster, frame: number, x: number, y: number, paint: Paint) => void,
  ) {
    const { frameWidth: w, frameHeight: h } = r
    const left = Math.max(0, Math.floor(-x / w)), right = Math.min(columns, Math.ceil((width - x) / w))
    const top = Math.max(0, Math.floor(-y / h)), bottom = Math.min(rows, Math.ceil((height - y) / h))
    let drawn = 0
    for (let row = top; row < bottom; row++) {
      for (let col = left; col < right; col++) {
        const id = cells[row * columns + col]
        if (id === -1) continue
        blit(r, id, x + col * w, y + row * h, paint)
        drawn++
      }
    }
    return drawn
  }

  function compose(callback: (draw: FrameDraw) => void) {
    check()
    if (active) throw Error('Nested frame.')
    const { pixelRounding: mode, quantizeBlending } = settings
    let valid = true
    let blockers: Occluder[] | undefined
    let sample: ReturnType<typeof lightSampler> | undefined
    let lit = false, matchPalette = false
    function checkFrame() {
      check()
      if (!valid) throw Error('Frame ended.')
    }
    function get(asset: Asset<string>, kind: string) {
      checkFrame()
      const raster = assets.get(asset)
      if (!raster || asset.kind !== kind) throw Error('Invalid or disposed ' + kind)
      return raster
    }
    function blit(r: Raster, frame: number, x: number, y: number, flip: Flip = {}) {
      const { frameWidth: w, frameHeight: h } = r
      const { opacity = 1 } = flip
      if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw RangeError('Invalid opacity.')
      const columns = r.width / w
      if (!Number.isInteger(frame) || frame < 0 || frame >= columns * (r.height / h))
        throw RangeError('Invalid frame index.')
      const start = frame % columns * w + Math.floor(frame / columns) * h * r.width
      x = snap(x, mode)
      y = snap(y, mode)
      if (!opacity) return
      for (let j = Math.max(0, -y); j < Math.min(h, height-y); j++) {
        const row = start + (flip.flipY ? h-1-j : j) * r.width
        for (let i = Math.max(0, -x); i < Math.min(w, width-x); i++) {
          const pixel = r.pixels[row + (flip.flipX ? w-1-i : i)]
          if (pixel < 0) continue
          const at = (y+j)*width+x+i
          let index = pixel & 65535
          if (lit && sample) index = blend.shade(index, sample(x+i, y+j), matchPalette)
          const alpha = (pixel >> 16) * opacity
          buffer[at] = alpha === 255 ? index : blend.mix(buffer[at], index, alpha, quantizeBlending)
        }
      }
    }
    buffer.fill(0)
    active = true
    try {
      const result = callback({
        image: (asset,x,y,flip) => blit(get(asset,'image'),0,x,y,flip),
        sprite: (asset,frame,x,y,flip) => blit(get(asset,'sheet'),frame,x,y,flip),
        blocker(asset, grid, x, y) {
          const { frameWidth: w, frameHeight: h } = get(asset, 'sheet')
          const maps = blockers ??= []
          maps.push({ ...grid, x: snap(x, mode), y: snap(y, mode), w, h })
        },
        tilemap(asset, grid, x, y, paint) {
          const r = get(asset,'sheet')
          return drawTiles(r, grid, snap(x, mode), snap(y, mode), paint, blit)
        },
        setLit(value) { lit = value },
        light(state, camera) {
          checkFrame()
          sample = lightSampler(width, height, state, blockers ?? [], (value, axis) => snap(value - camera[axis], mode))
          matchPalette = state.quantize
        },
        text(asset,value,x,y,paint) {
          const r = get(asset,'font')
          const origin = snap(x, mode)
          x = origin
          y = snap(y, mode)
          for (const ch of value) {
            if (ch === '\n') { x = origin; y += r.frameHeight; continue }
            const frame = r.glyphs!.get(ch)
            if (frame === undefined) throw Error('Missing glyph ' + ch)
            blit(r,frame,x,y,{ opacity: paint?.opacity })
            x += r.frameWidth
          }
        },
      }) as unknown
      if (result instanceof Promise) {
        // The caller gets the synchronous error. A late draw after await
        // would otherwise also cause an unhandled promise rejection.
        void result.catch(() => {})
        throw Error('drawFrame requires a synchronous callback.')
      }
      check()
      return buffer
    } finally {
      valid = active = false
    }
  }
  return {
    settings, retain, register, compose, check,
    onDispose(cleanup: () => void) {
      cleanups.add(cleanup)
      return () => cleanups.delete(cleanup)
    },
    dispose() {
      closed = true
      cleanups.forEach(cleanup => cleanup())
      cleanups.clear()
      buffer = new Uint32Array(0)
      assets.clear()
      indices.clear()
      blend.clear()
    },
  }
}
