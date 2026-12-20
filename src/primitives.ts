import type { Draw, FrameDraw, Paint } from './drawing'

/** All colours are palette indices. Coordinates are measured in virtual pixels. */
export interface Primitives {
  pixel(x: number, y: number, color: number, paint?: Paint): void
  line(x: number, y: number, endX: number, endY: number, color: number, paint?: Paint): void
  rect(x: number, y: number, width: number, height: number, color: number, paint?: Paint): void
  fillRect(x: number, y: number, width: number, height: number, color: number, paint?: Paint): void
}

/** Get primitive commands for the current synchronous drawFrame callback. */
export function primitives(draw: Draw): Primitives {
  const tools = (draw as FrameDraw).shapes
  if (!tools) throw Error('Expected a Spritr draw callback.')
  return tools
}

export interface Shape {
  kind: keyof Primitives
  x: number
  y: number
  widthOrEndX: number
  heightOrEndY: number
  color: number
  opacity: number
}

export function commands(size: number, submit: (shape: Shape) => void): Primitives {
  function send(
    kind: keyof Primitives,
    x: number,
    y: number,
    a: number,
    b: number,
    color: number,
    paint?: Paint
  ) {
    const opacity = paint?.opacity === undefined ? 1 : paint.opacity
    if (!Number.isInteger(color) || color < 0 || color >= size) throw RangeError('Invalid palette index.')
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw RangeError('Invalid opacity.')
    if (![x, y, a, b].every(Number.isFinite)) throw RangeError('Expected finite primitive coordinates.')
    if (
      (kind === 'rect' || kind === 'fillRect') &&
      (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0)
    )
      throw RangeError('Expected nonnegative integer rectangle dimensions.')
    submit({ kind, x, y, widthOrEndX: a, heightOrEndY: b, color, opacity })
  }
  return {
    pixel: (x, y, color, paint) => send('pixel', x, y, 1, 1, color, paint),
    line: (x, y, endX, endY, color, paint) => send('line', x, y, endX, endY, color, paint),
    rect: (x, y, w, h, color, paint) => send('rect', x, y, w, h, color, paint),
    fillRect: (x, y, w, h, color, paint) => send('fillRect', x, y, w, h, color, paint),
  }
}

// Walk only the visible part of the major axis. Evaluate from the original
// endpoints so clipping and reversing the segment preserve exactly the same pixels.
function line(
  x: number,
  y: number,
  endX: number,
  endY: number,
  width: number,
  height: number,
  plot: (x: number, y: number) => void
) {
  const steep = Math.abs(endY - y) > Math.abs(endX - x)
  let start = steep ? y : x,
    end = steep ? endY : endX
  let from = steep ? x : y,
    to = steep ? endX : endY
  if (start > end) {
    ;[start, end] = [end, start]
    ;[from, to] = [to, from]
  }
  const last = Math.min(end, (steep ? height : width) - 1)
  for (let i = Math.max(0, start); i <= last; i++) {
    const j = start === end ? from : Math.round(from + ((i - start) * (to - from)) / (end - start))
    if (j >= 0 && j < (steep ? width : height)) {
      if (steep) plot(j, i)
      else plot(i, j)
    }
  }
}

export function rasterize(
  shape: Shape,
  dx: number,
  dy: number,
  width: number,
  height: number,
  snap: (value: number) => number,
  plot: (x: number, y: number) => void
) {
  const x = snap(shape.x + dx),
    y = snap(shape.y + dy)
  if (shape.kind === 'line') {
    line(x, y, snap(shape.widthOrEndX + dx), snap(shape.heightOrEndY + dy), width, height, plot)
    return
  }
  const right = x + shape.widthOrEndX,
    bottom = y + shape.heightOrEndY
  const left = Math.max(0, x),
    limit = Math.min(width, right)
  if (left >= limit) return
  for (let row = Math.max(0, y); row < Math.min(height, bottom); row++) {
    if (shape.kind === 'rect' && row !== y && row !== bottom - 1) {
      if (x >= 0) plot(x, row)
      if (right <= width && right - 1 !== x) plot(right - 1, row)
    } else {
      for (let col = left; col < limit; col++) plot(col, row)
    }
  }
}
