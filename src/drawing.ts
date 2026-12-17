export interface Grid { frameWidth: number; frameHeight: number }
export interface Flip { flipX?: boolean; flipY?: boolean }
export interface Asset<K extends string> { readonly kind: K; dispose(): void }
type Picture = Asset<'image'>
type Sheet = Asset<'sheet'>
type Font = Asset<'font'>
export interface Draw {
  image(image: Picture, x: number, y: number, flip?: Flip): void
  sprite(sheet: Sheet, frame: number, x: number, y: number, flip?: Flip): void
  text(font: Font, value: string, x: number, y: number): void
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

export function drawing(width: number, height: number, palette: number[]) {
  const indices = new Map<number, number>()
  palette.forEach((color, index) => {
    if (!indices.has(color)) indices.set(color, index)
  })
  const assets = new Map<Asset<string>, Raster>()
  let buffer = new Uint16Array(width * height)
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
      if (alpha !== 255) throw Error('Partial alpha at pixel ' + i)
      const rgb = data[j] << 16 | data[j+1] << 8 | data[j+2]
      const index = indices.get(rgb)
      if (index === undefined) throw Error('Colour outside palette at pixel ' + i)
      pixels[i] = index
    }
    const handle = Object.freeze({ kind, dispose() { assets.delete(handle) } })
    assets.set(handle, { width, height, pixels, frameWidth, frameHeight, glyphs })
    return handle
  }

  function compose(callback: (draw: Draw) => void, mode: 'nearest' | 'floor' = 'nearest') {
    check()
    if (active) throw Error('Nested frame.')
    if (mode !== 'nearest' && mode !== 'floor') throw Error('Invalid snapping mode.')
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
      const columns = r.width / w
      if (!Number.isInteger(frame) || frame < 0 || frame >= columns * (r.height / h))
        throw RangeError('Invalid frame index.')
      const start = frame % columns * w + Math.floor(frame / columns) * h * r.width
      x = snap(x, mode)
      y = snap(y, mode)
      for (let j = Math.max(0, -y); j < Math.min(h, height-y); j++) {
        const row = start + (flip.flipY ? h-1-j : j) * r.width
        for (let i = Math.max(0, -x); i < Math.min(w, width-x); i++) {
          const index = r.pixels[row + (flip.flipX ? w-1-i : i)]
          if (index >= 0) buffer[(y+j)*width+x+i] = index
        }
      }
    }
    buffer.fill(0)
    active = true
    try {
      const result = callback({
        image: (asset,x,y,flip) => blit(get(asset,'image'),0,x,y,flip),
        sprite: (asset,frame,x,y,flip) => blit(get(asset,'sheet'),frame,x,y,flip),
        text(asset,value,x,y) {
          const r = get(asset,'font')
          const origin = snap(x, mode)
          x = origin
          y = snap(y, mode)
          for (const ch of value) {
            if (ch === '\n') { x = origin; y += r.frameHeight; continue }
            const frame = r.glyphs!.get(ch)
            if (frame === undefined) throw Error('Missing glyph ' + ch)
            blit(r,frame,x,y)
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
  return { register, compose, check, dispose() { closed = true; buffer = new Uint16Array(0); assets.clear(); indices.clear() } }
}
