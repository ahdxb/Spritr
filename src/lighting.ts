import type { TileGrid } from './tilemap'

/** A world-space source with linear falloff. Strength defaults to 1 and shadows to true. */
export interface PointLight {
  x: number
  y: number
  /** Positive radius up to 1,024 virtual pixels. */
  radius: number
  strength?: number
  shadows?: boolean
}

/** Ambient strength (default 0.25) and up to 16 additive lights. Defaults to palette shading. */
export interface Lighting {
  ambient?: number
  lights?: readonly PointLight[]
  mode?: 'palette' | 'continuous'
}

export function resolveLighting({ ambient = .25, lights = [], mode = 'palette' }: Lighting) {
  const unit = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1
  if (!unit(ambient) || (mode !== 'palette' && mode !== 'continuous') || lights.length > 16)
    throw RangeError('Invalid lighting settings.')
  const sources = Array.from(lights, ({ x, y, radius, strength = 1, shadows = true }) => {
    if (![x, y, radius].every(Number.isFinite) || radius <= 0 || radius > 1024 ||
        !unit(strength) || typeof shadows !== 'boolean') throw RangeError('Invalid point light.')
    return { x, y, radius, strength, shadows }
  })
  return { ambient, sources, quantize: mode === 'palette' }
}
export type LightingState = ReturnType<typeof resolveLighting>

export function shadowGrid(grid: TileGrid, solid: ReadonlySet<number>) {
  const { cells, columns, rows } = grid
  let left = columns, top = rows, right = 0, bottom = 0, count = 0
  const sparse: { col: number; row: number }[] = []
  for (let i = 0; i < cells.length; i++) {
    if (!solid.has(cells[i])) continue
    const col = i % columns, row = Math.floor(i / columns)
    left = Math.min(left, col)
    top = Math.min(top, row)
    right = Math.max(right, col + 1)
    bottom = Math.max(bottom, row + 1)
    if (++count <= 16) sparse.push({ col, row })
  }
  if (count) return { ...grid, solid, left, top, right, bottom, sparse: count <= 16 ? sparse : undefined }
}
export type ShadowGrid = NonNullable<ReturnType<typeof shadowGrid>>

export interface Occluder extends ShadowGrid {
  x: number
  y: number
  w: number
  h: number
}

function blocked({ x, y, w, h, cells, columns, solid, left, top, right, bottom, sparse }: Occluder,
  fromX: number, fromY: number, toX: number, toY: number) {
  const dx = toX - fromX, dy = toY - fromY
  const minX = Math.min(fromX, toX), maxX = Math.max(fromX, toX)
  const minY = Math.min(fromY, toY), maxY = Math.max(fromY, toY)
  function intersects(l: number, t: number, r: number, b: number) {
    if (maxX < l || minX > r || maxY < t || minY > b) return false
    // Test the two extreme corners against the ray's line without dividing.
    // Equality means the segment touches a corner and still casts a shadow.
    const near = dx * ((dx >= 0 ? t : b) - fromY) - dy * ((dy >= 0 ? r : l) - fromX)
    const far = dx * ((dx >= 0 ? b : t) - fromY) - dy * ((dy >= 0 ? l : r) - fromX)
    return near <= 0 && far >= 0
  }
  if (!intersects(x + left * w, y + top * h, x + right * w, y + bottom * h)) return false
  let col = Math.floor((fromX - x) / w), row = Math.floor((fromY - y) / h)
  const endCol = Math.floor((toX - x) / w), endRow = Math.floor((toY - y) / h)
  if (sparse) return sparse.some(cell =>
    (cell.col !== col || cell.row !== row) && (cell.col !== endCol || cell.row !== endRow) &&
    intersects(x + cell.col * w, y + cell.row * h, x + (cell.col + 1) * w, y + (cell.row + 1) * h))
  const stepX = Math.sign(dx), stepY = Math.sign(dy)
  // Distances are half-integer pixels. Cross-multiply to detect exact corners.
  let nextX = Math.abs(x + (col + (dx > 0 ? 1 : 0)) * w - fromX)
  let nextY = Math.abs(y + (row + (dy > 0 ? 1 : 0)) * h - fromY)
  const solidAt = (c: number, r: number) => c >= left && c < right && r >= top && r < bottom &&
    solid.has(cells[r * columns + c])
  while (col !== endCol || row !== endRow) {
    const atX = col === endCol ? Infinity : nextX * Math.abs(dy)
    const atY = row === endRow ? Infinity : nextY * Math.abs(dx)
    if (atX === atY && (solidAt(col + stepX, row) || solidAt(col, row + stepY))) return true
    if (atX <= atY) { col += stepX; nextX += w }
    if (atY <= atX) { row += stepY; nextY += h }
    if ((col !== endCol || row !== endRow) && solidAt(col, row)) return true
  }
  return false
}

export function lightSampler(
  width: number, height: number, light: LightingState, blockers: readonly Occluder[],
  project: (x: number, axis: 'x' | 'y') => number,
) {
  const { ambient } = light
  const sources = light.sources.map(source => ({
    ...source, x: project(source.x, 'x') + .5, y: project(source.y, 'y') + .5, radius2: source.radius ** 2,
  })).filter(({ x, y, radius, strength }) => strength > 0 &&
    x + radius > 0 && y + radius > 0 && x - radius < width && y - radius < height)
  return (x: number, y: number) => {
    let level = ambient
    for (const source of sources) {
      if (level >= 1) break
      const px = x + .5, py = y + .5
      const dist2 = (px - source.x) ** 2 + (py - source.y) ** 2
      if (dist2 > 0 && dist2 >= source.radius2) continue
      if (source.shadows && blockers.some(map => blocked(map, source.x, source.y, px, py))) continue
      level += source.strength * (1 - Math.sqrt(dist2) / source.radius)
    }
    return Math.min(1, level)
  }
}
