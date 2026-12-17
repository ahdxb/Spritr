import { licences } from './notices.mjs'
import { execFileSync } from 'node:child_process'
import { writeFileSync, cpSync } from 'node:fs'
import { build } from 'vite'

// A Pages deployment must never include untracked or ignored local assets.
const files = execFileSync('git', ['ls-files', '-z', '--', 'public/'], { encoding: 'utf8' })
await build({ base: '/Spritr/', build: { copyPublicDir: false } })
for (const file of files.split('\0').filter(Boolean)) {
  cpSync(file, 'dist/' + file.slice('public/'.length))
}
writeFileSync('dist/LICENSES.txt', licences)
