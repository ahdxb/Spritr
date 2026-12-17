// Run with node --expose-gc tests/benchmark.mjs [git-revision]
import { registerHooks } from 'node:module'
import { execFileSync } from 'node:child_process'
const revision = process.argv[2]
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/') && /^\.\/\w+$/.test(specifier))
      return next(specifier + '.ts', context)
    return next(specifier, context)
  },
  load(url, context, next) {
    const path = url.match(/\/(src\/\w+\.ts)$/)?.[1]
    if (!revision || !path) return next(url, context)
    const source = execFileSync('git', ['show', revision + ':' + path])
    return { format: 'module-typescript', source, shortCircuit: true }
  },
})
const { mixer } = await import('../src/blending.ts')
const { defaultPalette } = await import('../src/palette.ts')
const memory = () => {
  global.gc()
  const {heapUsed, arrayBuffers} = process.memoryUsage()
  return heapUsed + arrayBuffers
}
// Isolate heap deltas from garbage left by the previous palette.
if (process.argv[3]) benchmark(process.argv[3])
else for (const name of ['RGB565','custom','planes']) {
  execFileSync(process.execPath, ['--expose-gc', process.argv[1], revision ?? '', name],
    {stdio:'inherit'})
}
function benchmark(name) {
  const planes = name === 'planes'
  const before = memory()
  const start = performance.now()
  const palette = planes
    ? Array.from({length:65536}, (_,i)=>(i>=32768 ? 0xff0000 : 0) +
        (i%256)*256 + Math.round((i>>8&127)*255/127))
    : name === 'custom'
    ? Array.from({length:65536}, (_,i)=>Math.imul(i, 0x9e3779) & 0xffffff)
    : defaultPalette(16)
  const indices = new Map()
  palette.forEach((c,i)=>{ if (!indices.has(c)) indices.set(c,i) })
  const ready = performance.now()
  const {mix,clear} = mixer(palette,indices,8)
  const setup = performance.now()-ready
  let sum = 0
  function frame(f,strict=true) {
    const t = performance.now()
    if (planes) {
      for (let i=0;i<1024;i++) sum += mix(i*97%32768,65535,122+f,strict)
    } else for (let i=0;i<1024;i++)
      sum += mix(((i+1024*f)*97)%65536,65535-f,128,strict)
    return performance.now()-t
  }
  const cold = frame(0)
  let warm = planes ? 0 : frame(0)
  const batches = Array.from({length:planes ? 12 : 100},(_,i)=>frame(i+1))
  const changing = [...batches].sort((a,b)=>a-b)
  const percentile = p => changing[Math.ceil(p*changing.length)-1]
  const strictSum = sum
  if (planes) warm = frame(0)
  const unrestricted = frame(0,false)
  globalThis.keepAlive = {mix, palette, indices}
  const retained = memory()-before
  clear()
  delete globalThis.keepAlive
  console.log(name, {paletteAndMap:ready-start,setup,cold,warm,
    median:percentile(.5),p95:percentile(.95),max:percentile(1),unrestricted,retained,
    sum:planes ? strictSum : sum, ...(planes && {batches})})
}
