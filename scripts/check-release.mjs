import { join, relative } from 'node:path'
import { preview } from 'vite'
import { chromium, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'

const name = 'spritr-' + JSON.parse(readFileSync('package.json', 'utf8')).version
const temp = mkdtempSync('release/check-')
const browser = await chromium.launch({ channel: 'chrome' })
async function check(outDir, base, run) {
  const server = await preview({ configFile: false, base, build: { outDir },
    preview: { host: '127.0.0.1', port: 4183 } })
  try {
    const page = await browser.newPage()
    const failures = []
    page.on('response', r => { if (!r.ok() && r.status() !== 304) failures.push([r.status(), r.url()]) })
    page.on('pageerror', e => failures.push(e.message))
    const url = 'http://127.0.0.1:' + server.httpServer.address().port + base
    await page.goto(url)
    await run(page, url)
    expect(failures).toEqual([])
    await page.close()
    console.log('Passed', outDir)
  } finally {
    await server.close()
  }
}
try {
  execFileSync('unzip', ['-q', 'release/' + name + '.zip', '-d', temp])
  const assets = execFileSync('git', ['ls-files', '-z', '--', 'public/'], { encoding: 'utf8' })
    .split('\0').filter(Boolean).map(path => path.slice('public/'.length))
  const declarations = execFileSync('git', ['ls-files', '-z', '--', 'src/*.ts'], { encoding: 'utf8' })
    .split('\0').filter(Boolean).map(path => path.replace(/^src\//, 'types/').replace(/\.ts$/, '.d.ts'))
  for (const dir of ['public', 'browser']) {
    const root = temp + '/' + name + '/' + dir
    const extra = dir === 'browser' ? ['LICENSES.txt', 'spritr.js', 'spritr.d.ts', ...declarations, 'index.html'] : []
    const files = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter(entry => !entry.isDirectory())
      .map(entry => relative(root, join(entry.parentPath, entry.name)))
    expect(files.sort()).toEqual([...assets, ...extra].sort())
    for (const asset of assets) {
      expect(readFileSync(root + '/' + asset)).toEqual(readFileSync('public/' + asset))
    }
  }
  expect(readFileSync(temp + '/' + name + '/browser/LICENSES.txt')).toEqual(readFileSync('dist/LICENSES.txt'))
  await check(temp + '/' + name + '/browser', '/', async page => {
    await expect(page.locator('body')).toHaveAttribute('data-ready', 'true')
  })
  await check('dist', '/Spritr/', async (page, url) => {
    await page.locator('#play').click({ timeout: 5000 })
    await expect(page.locator('#play')).toHaveText('Pause')
    await page.locator('a[href="./bay.html"]').click({ timeout: 5000 })
    await expect(page.locator('output')).toContainText('320×180')
    await page.goto(url + 'tests/safari.html')
    await expect(page.locator('pre')).toContainText('PASS all 10 palettes', { timeout: 15000 })
    await page.goto(url + 'world.html')
    await expect(page.locator('#toggle')).toBeEnabled()
    await page.locator('#time').fill('46')
    await expect(page.locator('output')).toHaveText('0:46')
    await page.locator('#mode').click()
    await page.getByRole('button', { name: 'Collect star' }).click({ timeout: 5000 })
    for (let chapter = 1; chapter <= 12; chapter++) {
      await page.goto(url + 'docs/guide/play.html?chapter=' + chapter)
      await expect(page.locator('fieldset')).toBeEnabled()
      await expect(page.locator('#chapter')).toHaveValue(String(chapter))
      await expect(page.locator('#status')).toBeHidden()
    }
  })
} finally {
  await browser.close()
  rmSync(temp, { recursive: true, force: true })
}
