import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { decodeBytes } from '../src/load.ts'
import { resolvePalette } from '../src/palette.ts'

function run() {
  const { values, positionals: files } = parseArgs({
    allowPositionals: true,
    options: {
      depth: { type: 'string' },
      check: { type: 'string' },
      reserve: { type: 'string', multiple: true, default: [] },
    },
  })
  const depth = Number(values.depth)
  if (
    !files.length ||
    ![1, 2, 4, 8, 16].includes(depth) ||
    (values.check !== undefined && values.reserve.length)
  )
    throw Error(
      'Usage: node scripts/palette.mjs --depth BITS [--check palette.json | --reserve INDEX=RRGGBB] FILE...'
    )

  const checking = values.check !== undefined
  const palette = checking
    ? resolvePalette({ colorDepth: depth, palette: JSON.parse(readFileSync(values.check, 'utf8')) })
    : Array(2 ** depth).fill(null)
  for (const entry of values.reserve) {
    const match = /^(\d+)=([a-f\d]{6})$/i.exec(entry)
    if (!match || palette[Number(match[1])] !== null) throw Error('Invalid or repeated reservation ' + entry)
    palette[Number(match[1])] = parseInt(match[2], 16)
  }
  const known = new Set(palette)
  let slot = 0
  for (const path of files.sort()) {
    try {
      const { data, width } = decodeBytes(readFileSync(path))
      const missing = new Set()
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue
        const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
        if (known.has(rgb)) continue
        while (slot < palette.length && palette[slot] !== null) slot++
        if (slot === palette.length) {
          if (!missing.size)
            console.error(
              path,
              'first unmatched pixel',
              (i / 4) % width,
              Math.floor(i / 4 / width),
              'RGBA',
              ...data.subarray(i, i + 4)
            )
          missing.add(rgb)
        } else {
          palette[slot++] = rgb
          known.add(rgb)
        }
      }
      if (missing.size)
        throw Error(missing.size + (checking ? ' colours outside palette' : ' colours over capacity'))
    } catch (error) {
      console.error(path, error.message)
      process.exitCode = 1
    }
  }
  if (!checking && !process.exitCode) console.log(JSON.stringify(palette.map(rgb => rgb ?? palette[0] ?? 0)))
}

try {
  run()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
