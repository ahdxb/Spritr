import { trailTile } from '../story-art'

const columns = 96
const rows = 9
export const trailMap = {
  columns, rows,
  solidTiles: [trailTile.stone],
  tiles: Array.from({ length: columns * rows }, (_, i) => {
    const x = i % columns
    const y = Math.floor(i / columns)
    const crossing = x >= 23 && x < 41
    if (y === 7) return crossing ? trailTile.bridge : trailTile.path
    if (y === 8) return crossing ? -1 : trailTile.soil
    if (y >= 5 && x % 16 === 9) return trailTile.stone
    return -1
  }),
}
