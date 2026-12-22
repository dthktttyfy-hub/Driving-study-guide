import { clashes, regulatorySigns, warningSigns } from '../sign-pools.ts'
import type { Category } from '../sign-pools.ts'
import { shuffled } from '../../study/shuffle.ts'

export type Case = {
  target: string
  choices: string[]
}

export type Detective = {
  cases: Case[]
  index: number
  hints: number
  answer: string | null
  stars: number[]
}

const poolOf = (category: Category): readonly string[] =>
  category === 'warning' ? warningSigns : regulatorySigns

const otherCategory = (category: Category): Category =>
  category === 'warning' ? 'regulatory' : 'warning'

const findSign = (pool: readonly string[], seed: string, avoid: string[]): string =>
  shuffled(pool, seed).find(id => avoid.every(other => id !== other && !clashes(id, other)))!

export function dealCases(seed: string): Case[] {
  const categories = shuffled(['warning', 'warning', 'warning', 'regulatory', 'regulatory'] as const, seed + ':categories')
  const warnings = shuffled(warningSigns, seed + ':targets:warning')
  const regulatory = shuffled(regulatorySigns, seed + ':targets:regulatory')
  let warningIndex = 0
  let regulatoryIndex = 0

  return categories.map((category, index) => {
    const target = category === 'warning' ? warnings[warningIndex++] : regulatory[regulatoryIndex++]
    const same = findSign(poolOf(category), seed + ':same:' + index, [target])
    const opposite = findSign(poolOf(otherCategory(category)), seed + ':other:' + index, [target, same])
    return { target, choices: shuffled([target, same, opposite], seed + ':choices:' + index) }
  })
}

export function startDetective(seed: string): Detective {
  return { cases: dealCases(seed), index: 0, hints: 0, answer: null, stars: [] }
}

export function takeHint(state: Detective): Detective {
  if (state.answer !== null || state.hints >= 2 || state.index >= state.cases.length) return state
  return { ...state, hints: state.hints + 1 }
}

export function guess(state: Detective, id: string): Detective {
  if (state.answer !== null || state.index >= state.cases.length) return state
  const current = state.cases[state.index]
  if (!current.choices.includes(id)) return state
  return { ...state, answer: id, stars: [...state.stars, id === current.target ? 3 - state.hints : 0] }
}

export function nextCase(state: Detective): Detective {
  if (state.answer === null || state.index >= state.cases.length) return state
  return { ...state, index: state.index + 1, hints: 0, answer: null }
}
