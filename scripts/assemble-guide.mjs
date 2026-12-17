import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const chapter = Number(process.argv[2])
if (!Number.isInteger(chapter) || chapter < 1 || chapter > 12 || process.argv.length !== 3) {
  throw Error('Usage: node scripts/assemble-guide.mjs <chapter 1–12>')
}

const docs = new URL('../docs/guide/', import.meta.url)
const sources = new Map()
const chapters = readdirSync(docs).filter(name => /^\d\d-.*\.md$/.test(name)).sort()

function anchor(lines, prefix, location) {
  const matches = lines.flatMap((line, i) => line.trimStart().startsWith(prefix) ? [i] : [])
  if (matches.length !== 1) throw Error(location + ': expected one match for ' + prefix)
  return matches[0]
}

for (const name of chapters.slice(0, chapter)) {
  const lines = readFileSync(new URL(name, docs), 'utf8').split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('<!-- workshop: ')) continue
    const location = name + ':' + (i + 1)
    const match = /^<!-- workshop: (create|replace|before|after|between|line|delete) (.+) -->$/.exec(lines[i])
    if (!match) throw Error(location + ': invalid workshop edit')
    const [, edit, recipe] = match
    const [path, first, last] = recipe.split(' | ')
    if (path !== 'lantern-workshop.html' && !/^demo\/lantern-workshop\/[a-z-]+\.ts$/.test(path)) {
      throw Error(location + ': unexpected workshop file ' + path)
    }
    const original = sources.get(path)
    if ((edit === 'create') === Boolean(original)) throw Error(location + ': unexpected file state for ' + path)
    let block = []
    if (edit !== 'delete') {
      if (!/^```(html|ts)$/.test(lines[++i])) throw Error(location + ': missing code block')
      const end = lines.indexOf('```', i + 1)
      if (end === -1) throw Error(location + ': unterminated code block')
      block = lines.slice(i + 1, end)
      i = end
    }
    if (edit === 'create' || edit === 'replace') {
      sources.set(path, block)
      continue
    }
    const start = anchor(original, first, location)
    switch (edit) {
      case 'line':
      case 'delete':
        original.splice(start, 1, ...block)
        break
      case 'before':
        original.splice(start, 0, ...block)
        break
      case 'after':
        original.splice(start + 1, 0, ...block)
        break
      case 'between': {
        const end = anchor(original, last, location)
        if (end <= start) throw Error(location + ': reversed edit range')
        original.splice(start + 1, end - start - 1, ...block)
        break
      }
    }
  }
}

for (const path of sources.keys()) {
  if (existsSync(path)) throw Error('Workshop file already exists: ' + path)
}
for (const [path, lines] of sources) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, lines.join('\n') + '\n', { flag: 'wx' })
}
console.log('Assembled chapter ' + chapter + '. Open /lantern-workshop.html with Vite running.')
