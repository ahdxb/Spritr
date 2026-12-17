/** Row-major sheet frame IDs, with -1 for empty cells. */
export interface TilemapData {
  columns: number
  rows: number
  tiles: ArrayLike<number>
  /** Frame IDs that cast hard shadows on lit world layers with full camera scroll. */
  solidTiles?: readonly number[]
}

export function copyMap({ columns, rows, tiles }: TilemapData, frames: number) {
  if (!Number.isSafeInteger(columns) || columns < 1 || !Number.isSafeInteger(rows) || rows < 1 ||
      !Number.isSafeInteger(columns * rows) || tiles.length !== columns * rows)
    throw RangeError('Invalid tilemap dimensions or tile count.')
  const cells = new Int32Array(tiles.length)
  for (let i = 0; i < cells.length; i++) {
    const id = tiles[i]
    if (!Number.isInteger(id) || id < -1 || id >= frames || id > 0x7fffffff)
      throw RangeError('Invalid tile ID at cell ' + i)
    cells[i] = id
  }
  return { columns, rows, cells }
}

export type TileGrid = ReturnType<typeof copyMap>
