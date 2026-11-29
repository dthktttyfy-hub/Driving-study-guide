import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { buildInfo } from './scripts/build-info.mjs'

export default defineConfig(() => {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  const info = JSON.stringify(buildInfo(version, new Date(), randomUUID()))
  return {
    define: { __ROAD_READY_BUILD__: info },
    plugins: [{
      name: 'road-ready-build-info',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'build-info.json', source: info + '\n' })
      },
    }],
  }
})
