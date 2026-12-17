import { licences } from './notices.mjs'
import { build } from 'vite'
import { writeFileSync, cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const name = 'spritr-' + version
mkdirSync('release', { recursive: true })
const temp = mkdtempSync('release/build-')
const root = temp + '/' + name
try {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  for (const file of files.split('\0').filter(Boolean)) {
    if (/^(src|demo|public|tests|docs|scripts|essays)\//.test(file) ||
        /^(LICENSE|README.md|PROJECT.md|package(-lock)?.json|tsconfig.json|.*\.config\.ts|index.html|bay.html|world.html|\.gitignore)$/.test(file)) {
      cpSync(file, root + '/' + file)
    }
  }
  await build({
    root, configFile: false, publicDir: false,
    build: {
      outDir: 'browser', minify: true,
      lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'spritr.js' },
    },
  })
  writeFileSync(root + '/browser/LICENSES.txt', licences)
  // Use the tracked assets staged above, never the working public directory.
  cpSync(root + '/public', root + '/browser', { recursive: true })
  cpSync(root + '/scripts/first-frame.html', root + '/browser/index.html')
  execFileSync('zip', ['-q', '-X', '-r', name + '.zip', name], { cwd: temp })
  renameSync(temp + '/' + name + '.zip', 'release/' + name + '.zip')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
