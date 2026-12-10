import { useCallback, useEffect, useState } from 'react'
import { emptyProgress } from './model'
import type { Progress, Update } from './model'

const dbName = 'road-ready-sd'
let connection: Promise<IDBDatabase> | undefined

function getDatabase() {
  if (!connection) connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('progress')
    request.onerror = () => reject(new Error(request.error?.message ?? 'Progress storage could not be opened.'))
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => { database.close(); connection = undefined }
      resolve(database)
    }
  }).catch(error => { connection = undefined; throw error })
  return connection
}

async function transact(update?: (value: Progress) => Progress) {
  const database = await getDatabase()
  return new Promise<Progress>((resolve, reject) => {
    const transaction = database.transaction('progress', update ? 'readwrite' : 'readonly')
    const store = transaction.objectStore('progress')
    const request = store.get('student')
    let next: Progress
    let failure: unknown
    request.onsuccess = () => {
      const previous: Progress = (request.result ?? emptyProgress()) as Progress
      try {
        next = update ? update(previous) : previous
        // Same-reference updaters write nothing. Any real write advances the
        // device-local revision so a later restore can detect intervening writes.
        if (update && next !== previous) {
          next = { ...next, rev: (previous.rev ?? 0) + 1 }
          store.put(next, 'student')
        }
      } catch (error) {
        failure = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(next)
    transaction.onabort = () => reject(failure instanceof Error ? failure : new Error(transaction.error?.message ?? 'Progress could not be saved.'))
    transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'Progress could not be saved.'))
  })
}

const broadcast = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('road-ready-progress')

export function useProgress() {
  const [progress, setProgress] = useState<Progress>()
  const [problem, setProblem] = useState('')
  const refresh = useCallback(() => {
    transact().then(value => { setProgress(value); setProblem('') }).catch(() => setProblem('Progress storage could not be opened. Check Safari storage settings and try again.'))
  }, [])
  useEffect(() => {
    refresh()
    broadcast?.addEventListener('message', refresh)
    return () => broadcast?.removeEventListener('message', refresh)
  }, [refresh])
  const update: Update = useCallback(async apply => {
    try {
      const value = await transact(apply)
      setProgress(value)
      setProblem('')
      broadcast?.postMessage('changed')
    } catch (error) {
      setProblem('That change could not be saved. Try again.')
      // Keep the updater's own error so callers can distinguish a conflict
      // (for example a restore) from a generic storage failure.
      throw error instanceof Error ? error : new Error('Progress could not be saved.')
    }
  }, [])
  return { progress, problem, refresh, update }
}
