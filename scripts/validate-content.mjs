import { existsSync } from 'node:fs'

if (!existsSync(new URL('../src/content.json', import.meta.url))) {
  console.log('Curriculum dataset pending its implementation issue.')
} else {
  throw new Error('A curriculum must ship with its validator.')
}
