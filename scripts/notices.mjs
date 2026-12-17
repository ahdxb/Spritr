import { readFileSync, writeFileSync } from 'node:fs'

const notices = ['Spritr', readFileSync('LICENSE', 'utf8')]
for (const name of ['fast-png', 'fflate', 'iobuffer']) {
  const dir = 'node_modules/' + name
  const { version } = JSON.parse(readFileSync(dir + '/package.json', 'utf8'))
  notices.push(name + ' ' + version, readFileSync(dir + '/LICENSE', 'utf8'))
}
writeFileSync('dist/LICENSES.txt', notices.join('\n'))
