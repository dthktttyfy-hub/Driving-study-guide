import { oddWarningSigns, regulatorySigns } from '../sign-pools.ts'
import { shuffled } from '../../study/shuffle.ts'

export type OddRound = {
  majority: 'warning' | 'regulatory'
  signs: string[]
  outsider: number
}

export function dealOdd(seed: string): OddRound[] {
  const slots = shuffled([0, 1, 2, 3], seed + ':slots')
  const kinds = shuffled(['warning', 'warning', 'regulatory', 'regulatory'] as const, seed + ':kinds')
  const warnings = shuffled(oddWarningSigns, seed + ':warnings')
  const regulatory = shuffled(regulatorySigns, seed + ':regulatory')
  let warningIndex = 0
  let regulatoryIndex = 0

  return slots.map((outsider, round) => {
    const majority = kinds[round]
    const signs: string[] = []
    for (let slot = 0; slot < 4; slot++) {
      if (slot === outsider) continue
      signs[slot] = majority === 'warning' ? warnings[warningIndex++] : regulatory[regulatoryIndex++]
    }
    signs[outsider] = majority === 'warning' ? regulatory[regulatoryIndex++] : warnings[warningIndex++]
    return { majority, signs, outsider }
  })
}
