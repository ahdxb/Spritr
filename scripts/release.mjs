import { licences } from './notices.mjs'
import { build } from 'vite'
import { writeFileSync, cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function compile(dir) {
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--project', dir], { stdio: 'inherit' })
}

function declarations(root) {
  // Compile the staged library alone. Demos and tests aren't part of the browser API.
  const config = root + '/tsconfig.declarations.json'
  writeFileSync(
    config,
    JSON.stringify({
      extends: './tsconfig.json',
      include: ['src/index.ts'],
      compilerOptions: {
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
        rootDir: 'src',
        outDir: 'browser/types',
      },
    })
  )
  compile(config)
  rmSync(config)
  writeFileSync(root + '/browser/spritr.d.ts', "export * from './types/index.js'\n")
}

function checkConsumer(zip, name) {
  // Extract only the files a TypeScript game copies. Avoid resolving source or ambient project types.
  const dir = mkdtempSync(join(tmpdir(), 'spritr-consumer-'))
  try {
    const browser = name + '/browser/'
    execFileSync('unzip', [
      '-q',
      zip,
      browser + 'spritr.js',
      browser + 'spritr.d.ts',
      browser + 'types/*',
      '-d',
      dir,
    ])
    const game = join(dir, browser)
    cpSync('scripts/consumer.ts', join(game, 'game.ts'))
    writeFileSync(
      join(game, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          types: [],
          skipLibCheck: false,
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
        },
      })
    )
    compile(game)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const name = 'spritr-' + version
mkdirSync('release', { recursive: true })
const temp = mkdtempSync('release/build-')
const root = temp + '/' + name
try {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  for (const file of files.split('\0').filter(Boolean)) {
    if (
      /^(src|demo|public|tests|docs|scripts|essays)\//.test(file) ||
      /^(LICENSE|README.md|PROJECT.md|package(-lock)?.json|tsconfig.json|.*\.config\.ts|index.html|bay.html|world.html|\.gitignore|\.prettierrc\.json)$/.test(
        file
      )
    ) {
      cpSync(file, root + '/' + file)
    }
  }
  await build({
    root,
    configFile: false,
    publicDir: false,
    build: {
      outDir: 'browser',
      minify: true,
      lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'spritr.js' },
    },
  })
  writeFileSync(root + '/browser/LICENSES.txt', licences)
  // Use the tracked assets staged above, never the working public directory.
  cpSync(root + '/public', root + '/browser', { recursive: true })
  cpSync(root + '/scripts/first-frame.html', root + '/browser/index.html')
  declarations(root)
  execFileSync('zip', ['-q', '-X', '-r', name + '.zip', name], { cwd: temp })
  checkConsumer(temp + '/' + name + '.zip', name)
  renameSync(temp + '/' + name + '.zip', 'release/' + name + '.zip')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
