import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { encode } from 'fast-png'
import { expect, test } from 'vitest'

test('offline batches honour reserved colours, visible edges, order and capacity', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spritr-palette-'))
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['scripts/palette.mjs', ...args], { encoding: 'utf8' })
  try {
    const a = join(dir, 'a.png'),
      b = join(dir, 'b.png'),
      file = join(dir, 'palette.json')
    for (const [index, name] of [a, b].entries()) {
      const data = new Uint8Array([9, 9, 9, 0, 0, 0, index + 1, 1])
      writeFileSync(name, encode({ width: 2, height: 1, data }))
    }
    const args = ['--depth', '2', '--reserve', '0=123456', '--reserve', '2=000002']
    const result = run(...args, b, a)
    expect(result.status).toBe(0)
    expect(JSON.parse(result.stdout)).toEqual([0x123456, 1, 2, 0x123456])
    expect(run(...args, a, b).stdout).toBe(result.stdout)
    writeFileSync(file, result.stdout)
    expect(run('--depth', '2', '--check', file, a, b).status).toBe(0)
    const overflow = run('--depth', '1', '--reserve', '0=123456', a, b)
    expect(overflow.status).toBe(1)
    expect(overflow.stderr).toContain('b.png')
    expect(overflow.stdout).toBe('')
    writeFileSync(file, '[0,0]')
    const invalid = run('--depth', '1', '--check', file, a, b)
    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain('a.png')
    expect(invalid.stderr).toContain('b.png')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
