import { useEffect, useState } from 'react'
import type { Item, Progress } from '../state/model'
import { changeActivity, newActivity, sameActivityItems, saveActivity } from '../state/activity'
import type { Activity, ActivityKind } from '../state/activity'
import type { Tools } from './types'

export function useActivity(tools: Tools, key: string, kind: ActivityKind, items: Item[], total: number) {
  const [initial, setInitial] = useState(() => {
    const saved = tools.progress.activities?.[key]
    return saved && saved.kind === kind && sameActivityItems(saved, items) &&
      !tools.progress.completed.some(row => row.id === saved.id) ? saved : newActivity(kind, items, total)
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const activity = tools.progress.activities?.[key]
  const ready = activity?.id === initial.id
  useEffect(() => {
    if (ready) return
    void tools.update(progress => {
      const current = progress.activities?.[key]
      if (current && current.id !== initial.id && !progress.completed.some(row => row.id === current.id) && sameActivityItems(current, items)) {
        throw new Error('This activity changed in another tab. Reopen it to continue.')
      }
      return saveActivity(progress, key, initial)
    }).catch(error => setError(error instanceof Error ? error.message : 'The activity could not be saved.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- registration is keyed to the activity's initial state; key, items and tools stay stable while it is mounted.
  }, [initial])

  async function commit(apply: (activity: Activity, progress: Progress) => Progress) {
    if (!ready || saving) return false
    setSaving(true)
    setError('')
    try { await tools.update(progress => changeActivity(progress, key, activity, apply)); return true }
    catch (error) { setError((error as Error).message); return false }
    finally { setSaving(false) }
  }
  async function restart() {
    if (!ready || saving || !confirm('Start this activity again? Your recorded answers will be kept.')) return
    const next = newActivity(kind, items, total)
    setSaving(true)
    try {
      await tools.update(progress => changeActivity(progress, key, activity, (_, current) => saveActivity(current, key, next)))
      setInitial(next)
      setError('')
    } catch (error) { setError((error as Error).message) }
    finally { setSaving(false) }
  }
  const changed = activity && activity.id !== initial.id
  return { activity: ready ? activity : undefined, saving, error: error || (changed ? 'This activity changed in another tab. Go back and reopen it to continue.' : ''), commit, restart }
}

export function ActivityStatus({ error, restart, saving }: { error: string; restart: () => void; saving: boolean }) {
  return <>{error && <p role="alert">{error}</p>}<button className="action secondary" disabled={saving} onClick={restart}>Start over</button></>
}

export function OpeningActivity({ error, back }: { error: string; back: () => void }) {
  return <section className="session stack"><p role={error ? 'alert' : 'status'}>{error || 'Opening saved activity…'}</p><button className="action secondary" onClick={back}>Back</button></section>
}
