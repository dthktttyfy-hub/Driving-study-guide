import { createHash } from 'node:crypto'

export function buildInfo(version, builtAt, uniqueBuildKey) {
  const buildDate = builtAt.toISOString()
  const buildId = createHash('sha256')
    .update(JSON.stringify([version, buildDate, uniqueBuildKey]))
    .digest('hex')
    .slice(0, 12)
  return { version, buildDate, buildId }
}
