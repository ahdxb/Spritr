import { farRidge, nearRidge, tile } from './world-art'

export const worldColumns = 96
export const worldRows = 9

export const terrain = {
  columns: worldColumns,
  rows: worldRows,
  solidTiles: [tile.wall],
  tiles: Array.from({ length: worldColumns * worldRows }, (_, i) => {
    const col = i % worldColumns, row = Math.floor(i / worldColumns)
    if (row === 7) return tile.terrain
    if (row > 7) return tile.ground
    if (col % 16 === 9 && row >= 5) return tile.wall
    return -1
  }),
}

export const sky = {
  columns: 16,
  rows: worldRows,
  tiles: Array.from({ length: 16 * worldRows }, (_, i) =>
    i < 64 && i % 3 === 0 ? tile.stars : tile.sky),
}

function mountains(ridge: number[][], columns: number) {
  return {
    columns, rows: 2,
    tiles: Array.from({ length: columns * 2 }, (_, i) =>
      ridge[(i % columns) % ridge.length][Math.floor(i / columns)]),
  }
}

// Cover the viewport plus each layer's share of the 80-tile camera range.
export const distant = mountains(farRidge, 16 + Math.ceil(80 / 3))
export const nearby = mountains(nearRidge, 16 + 80 / 2)
