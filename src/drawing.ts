import { mixer, policies } from './blending'
export interface Grid { frameWidth: number; frameHeight: number }
export interface Paint { opacity?: number }
export interface Flip extends Paint { flipX?: boolean; flipY?: boolean }
export interface Asset<K extends string> { readonly kind: K; dispose(): void }
type Picture = Asset<'image'>
type Sheet = Asset<'sheet'>
type Font = Asset<'font'>
export interface Draw {
  image(image: Picture, x: number, y: number, flip?: Flip): void
  sprite(sheet: Sheet, frame: number, x: number, y: number, flip?: Flip): void
  text(font: Font, value: string, x: number, y: number, paint?: Paint): void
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

  function compose(callback: (draw: Draw) => void) {
    check()
    if (active) throw Error('Nested frame.')
    const { pixelRounding: mode, quantizeBlending } = settings
    let valid = true
    function get(asset: Asset<string>, kind: string) {
      check()
      if (!valid) throw Error('Frame ended.')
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
      for (let j = Math.max(0, -y); j < Math.min(h, height-y); j++) {
        const row = start + (flip.flipY ? h-1-j : j) * r.width
        for (let i = Math.max(0, -x); i < Math.min(w, width-x); i++) {
          const pixel = r.pixels[row + (flip.flipX ? w-1-i : i)]
          if (pixel < 0) continue
          const at = (y+j)*width+x+i
          const index = pixel & 65535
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
  return { settings, retain, register, compose, check, dispose() { closed = true; buffer = new Uint32Array(0); assets.clear(); indices.clear(); blend.clear() } }
}
