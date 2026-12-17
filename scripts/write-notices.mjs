import { writeFileSync } from 'node:fs'
import { licences } from './notices.mjs'

writeFileSync('dist/LICENSES.txt', licences)
