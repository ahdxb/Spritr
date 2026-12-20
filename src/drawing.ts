import { commands, rasterize, type Primitives, type Shape } from './primitives'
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
export type PaletteRemap = Readonly<Record<number, number>>
export interface SpritePaint extends Flip {
  /** Substitute source indices once, before lighting and blending. */
  remap?: PaletteRemap
  /** Offset from the displayed frame’s top-left before snapping. */
  anchorX?: number
  anchorY?: number
  /** Clockwise turns before reflection in the displayed axes. */
  quarterTurns?: 0 | 1 | 2 | 3
}
type Picture = Asset<'image'>
type Sheet = Asset<'sheet'>
type Font = Asset<'font'>
/** Direct drawing commands, valid only inside the synchronous drawFrame callback. */
export interface Draw {
  /** Draw a complete image at its top-left corner in virtual pixels. */
  image(image: Picture, x: number, y: number, flip?: Flip): void
  /** Draw a zero-based sheet frame in virtual pixels. */
  sprite(sheet: Sheet, frame: number, x: number, y: number, flip?: SpritePaint): void
  /** Draw bitmap text at the supplied virtual coordinates. */
  text(font: Font, value: string, x: number, y: number, paint?: Paint): void
}
export interface FrameDraw extends Draw {
  readonly shapes: Primitives
  shape(shape: Shape, dx: number, dy: number, opacity: number): void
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
  layout?: ReturnType<typeof fontLayout>
}

interface FontGrid extends Grid {
  advances?: readonly number[]
  lineHeight?: number
}

function fontLayout(characters: string, grid: FontGrid, capacity: number) {
  if (typeof characters !== 'string' || !characters) throw Error('Missing font characters.')
  const chars = Array.from(characters)
  const glyphs = new Map(chars.map((ch, i) => [ch, i]))
  if (glyphs.size !== chars.length || glyphs.size > capacity) throw Error('Invalid font characters.')
  const { advances, lineHeight = grid.frameHeight, frameWidth } = grid
  if (!Number.isSafeInteger(lineHeight) || lineHeight < 1) throw RangeError('Invalid font lineHeight.')
  if (advances !== undefined && (!Array.isArray(advances) || advances.length !== chars.length ||
      Array.from(advances).some(n => !Number.isSafeInteger(n) || n < 0)))
    throw RangeError('Invalid font advances.')
  const widths = advances?.slice()
  return (value: string, paint?: (frame: number, x: number, y: number) => void) => {
    let x = 0, y = 0, width = 0
    for (const ch of value) {
      if (ch === '\n') {
        x = 0
        y += lineHeight
        continue
      }
      const frame = glyphs.get(ch)
      if (frame === undefined) throw Error('Missing glyph ' + ch)
      paint?.(frame, x, y)
      x += widths?.[frame] ?? frameWidth
      width = Math.max(width, x)
    }
    return { width, height: y + lineHeight }
  }
}

const fonts = new WeakMap<Asset<string>, ReturnType<typeof fontLayout>>()

function fontMetrics(font: Font) {
  const measure = fonts.get(font)
  if (!measure) throw Error('Invalid or disposed font')
  return measure
}

/** Widest line advance and total line height in virtual pixels. */
export function measureText(font: Asset<'font'>, value: string) {
  return fontMetrics(font)(value)
}

/** Replace spaces between words with line breaks as needed. Oversized words stay intact. */
export function wrapText(font: Asset<'font'>, value: string, maxWidth: number): string {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) throw RangeError('Expected a positive finite maxWidth.')
  const measure = fontMetrics(font)
  return value.split('\n').map(line => {
    const parts = line.split(/( +)/)
    let width = measure(parts[0]).width
    for (let i = 1; i < parts.length; i += 2) {
      const gap = measure(parts[i]).width
      const word = parts[i + 1]
      const advance = measure(word).width
      // Keep indentation and trailing spaces. Only break between two words.
      if (parts[i - 1] && word && width + gap + advance > maxWidth) {
        parts[i] = '\n'
        width = advance
      } else {
        width += gap + advance
      }
    }
    return parts.join('')
  }).join('\n')
}

export function drawing(width: number, height: number, palette: number[], settings = policies({})) {
  const indices = new Map<number, number>()
  palette.forEach((color, index) => {
    if (!indices.has(color)) indices.set(color, index)
  })
  const prepared = new WeakSet<PaletteRemap>()
  function copyRemap(mapping?: PaletteRemap): PaletteRemap | undefined {
    if (mapping === undefined || prepared.has(mapping)) return mapping
    if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(mapping)))
      throw RangeError('Expected a palette index map.')
    const copy: Record<number, number> = Object.create(null)
    for (const [key, target] of Object.entries(mapping)) {
      const source = Number(key)
      if (String(source) !== key || !Number.isInteger(source) || source < 0 || source >= palette.length ||
          !Number.isInteger(target) || target < 0 || target >= palette.length)
        throw RangeError('Invalid palette remap index.')
      copy[source] = target
    }
    prepared.add(copy)
    return Object.freeze(copy)
  }
  const blend = mixer(palette, indices, settings.alphaBits)
  const assets = new Map<Asset<string>, Raster>()
  const cleanups = new Set<() => void>()
  let buffer = new Uint32Array(width * height)
  let closed = false
  let active = false
  function check() {
    if (closed) throw Error('Spritr has been disposed.')
  }

  function register<K extends string>(
    kind: K,
    image: Pick<ImageData, 'width' | 'height' | 'data'> & { source?: string },
    grid: FontGrid = { frameWidth: image.width, frameHeight: image.height },
    characters?: string
  ): Asset<K> {
    check()
    const { width, height, data, source } = image
    const { frameWidth, frameHeight } = grid
    if (![frameWidth, frameHeight].every(n => Number.isInteger(n) && n > 0)
        || width % frameWidth || height % frameHeight) throw RangeError('Invalid frame grid.')
    const layout = kind === 'font' ? fontLayout(characters!, grid, width * height / frameWidth / frameHeight) : undefined
    const pixels = new Int32Array(width * height)
    for (let i = 0; i < pixels.length; i++) {
      const j = i * 4
      const alpha = data[j+3]
      if (!alpha) { pixels[i] = -1; continue }
      const rgb = data[j] << 16 | data[j+1] << 8 | data[j+2]
      const index = indices.get(rgb)
      if (index === undefined) {
        const cause = Error('Colour outside palette at pixel ' + i)
        const sample = 'RGBA(' + data.subarray(j, j+4).join(', ') + ')'
        const point = '(' + i % width + ', ' + Math.floor(i / width) + ')'
        throw Error((source ? source + ': ' : '') + cause.message + ' ' + point + ', ' + sample +
          ', ' + Math.log2(palette.length) + '-bit palette', { cause })
      }
      pixels[i] = index | alpha << 16
    }
    const handle = own(kind, { width, height, pixels, frameWidth, frameHeight, layout })
    if (layout) fonts.set(handle, layout)
    return handle
  }

  // Each owner gets a separate handle to the same raster.
  function own<K extends string>(kind: K, raster: Raster): Asset<K> {
    const handle = Object.freeze({ kind, dispose() {
      assets.delete(handle)
      if (kind === 'font') fonts.delete(handle)
    } })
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
    function write(x: number, y: number, index: number, alpha: number) {
      const at = y * width + x
      if (lit && sample) index = blend.shade(index, sample(x, y), matchPalette)
      buffer[at] = alpha === 255 ? index : blend.mix(buffer[at], index, alpha, quantizeBlending)
    }
    function shape(command: Shape, dx: number, dy: number, opacity: number) {
      checkFrame()
      if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw RangeError('Invalid opacity.')
      const alpha = 255 * command.opacity * opacity
      if (!alpha) return
      rasterize(command, dx, dy, width, height, value => snap(value, mode),
        (x, y) => write(x, y, command.color, alpha))
    }
    function blit(r: Raster, frame: number, x: number, y: number, flip: Flip = {}, turns = 0, remap?: PaletteRemap) {
      const { frameWidth, frameHeight } = r
      const { opacity = 1 } = flip
      if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw RangeError('Invalid opacity.')
      const columns = r.width / frameWidth
      if (!Number.isInteger(frame) || frame < 0 || frame >= columns * (r.height / frameHeight))
        throw RangeError('Invalid frame index.')
      let start = frame % columns * frameWidth + Math.floor(frame / columns) * frameHeight * r.width
      // Traverse the source in displayed order. A clockwise turn starts at the bottom left.
      let w = frameWidth, h = frameHeight, stepX = 1, stepY = r.width
      if (turns !== 0) {
        if (!Number.isInteger(turns) || turns < 1 || turns > 3) throw RangeError('Invalid quarterTurns.')
        if (turns !== 2) {
          w = frameHeight
          h = frameWidth
          stepX = -r.width
          stepY = 1
          start += (frameHeight - 1) * r.width
        }
      }
      if (!!flip.flipX !== (turns >= 2)) {
        start += (w - 1) * stepX
        stepX = -stepX
      }
      if (!!flip.flipY !== (turns >= 2)) {
        start += (h - 1) * stepY
        stepY = -stepY
      }
      x = snap(x, mode)
      y = snap(y, mode)
      if (!opacity) return
      for (let j = Math.max(0, -y); j < Math.min(h, height-y); j++) {
        const row = start + j * stepY
        for (let i = Math.max(0, -x); i < Math.min(w, width-x); i++) {
          const pixel = r.pixels[row + i * stepX]
          if (pixel < 0) continue
          const index = pixel & 65535
          write(x+i, y+j, remap?.[index] ?? index, (pixel >> 16) * opacity)
        }
      }
    }
    buffer.fill(0)
    active = true
    try {
      const result = callback({
        get shapes() { return commands(palette.length, command => shape(command, 0, 0, 1)) },
        shape,
        image: (asset,x,y,flip) => blit(get(asset,'image'),0,x,y,flip),
        sprite: (asset,frame,x,y,paint) =>
          blit(get(asset,'sheet'),frame,x - (paint?.anchorX ?? 0),y - (paint?.anchorY ?? 0),paint,paint?.quarterTurns,copyRemap(paint?.remap)),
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
          const left = snap(x, mode), top = snap(y, mode)
          r.layout!(value, (frame, dx, dy) => blit(r, frame, left + dx, top + dy, { opacity: paint?.opacity }))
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
    settings, retain, register, compose, check, copyRemap, paletteSize: palette.length,
    onDispose(cleanup: () => void) {
      cleanups.add(cleanup)
      return () => cleanups.delete(cleanup)
    },
    dispose() {
      closed = true
      cleanups.forEach(cleanup => cleanup())
      cleanups.clear()
      buffer = new Uint32Array(0)
      for (const handle of assets.keys()) fonts.delete(handle)
      assets.clear()
      indices.clear()
      blend.clear()
    },
  }
}
