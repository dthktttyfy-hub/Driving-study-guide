import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../dist/', import.meta.url))
const paths = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
  .map(entry => relative(dist, join(entry.parentPath, entry.name)).split('\\').join('/'))
  .filter(path => path !== 'sw.js' && !path.startsWith('_') && !path.endsWith('.pdf')).sort()
const worker = readFileSync(new URL('../src/offline/worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(worker)
for (const path of paths) hash.update(path).update(readFileSync(join(dist, path)))
const release = hash.digest('hex').slice(0, 16)
writeFileSync(join(dist, 'sw.js'), 'const RELEASE = ' + JSON.stringify(release) + '\nconst PRECACHE = ' + JSON.stringify(paths) + '\n' + worker)
console.log('Offline release ' + release + ' · ' + paths.length + ' precached files')
