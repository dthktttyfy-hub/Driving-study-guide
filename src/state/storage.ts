import { useCallback, useEffect, useRef, useState } from 'react'
import { hasProgress } from './backup.ts'
import { requestPersistence } from './durability.ts'
import type { StorageDurability } from './durability.ts'
import { looksIntact } from './integrity.ts'
import { emptyProgress } from './model.ts'
import type { Progress, Update } from './model.ts'

const dbName = 'road-ready-sd'
let connection: Promise<IDBDatabase> | undefined
let persistenceRequested = false

/** Local metadata kept beside the progress record under the 'meta' key. */
export type StorageMeta = { lastBackupAt?: number; reminderDismissedAt?: number }

const damagedMessage = 'Saved progress looks damaged. Download it from Settings before making changes.'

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

async function readMeta(): Promise<StorageMeta> {
  const database = await getDatabase()
  return new Promise<StorageMeta>((resolve, reject) => {
    const transaction = database.transaction('progress', 'readonly')
    const request = transaction.objectStore('progress').get('meta')
    request.onsuccess = () => resolve((request.result ?? {}) as StorageMeta)
    request.onerror = () => reject(new Error(request.error?.message ?? 'Progress storage could not be opened.'))
  })
}

async function writeMeta(meta: StorageMeta) {
  const database = await getDatabase()
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction('progress', 'readwrite')
    transaction.objectStore('progress').put(meta, 'meta')
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'Progress storage could not be opened.'))
  })
}

async function readStored(): Promise<unknown> {
  const database = await getDatabase()
  return new Promise<unknown>((resolve, reject) => {
    const transaction = database.transaction('progress', 'readonly')
    const request = transaction.objectStore('progress').get('student')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error(request.error?.message ?? 'Progress storage could not be opened.'))
  })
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
  const [durability, setDurability] = useState<StorageDurability>()
  const [meta, setMeta] = useState<StorageMeta>({})
  const [damaged, setDamaged] = useState(false)
  const damagedRef = useRef(false)
  const refresh = useCallback(() => {
    readStored().then(record => {
      if (record !== undefined && !looksIntact(record)) {
        // Keep the stored record untouched; render a throwaway copy so the
        // learner can still open Settings and download it.
        damagedRef.current = true
        setDamaged(true)
        setProgress(emptyProgress())
        setProblem(damagedMessage)
        return
      }
      damagedRef.current = false
      setDamaged(false)
      setProgress(record === undefined || record === null ? emptyProgress() : record)
      setProblem('')
    }).catch(() => setProblem('Progress storage could not be opened. Check Safari storage settings and try again.'))
    readMeta().then(setMeta).catch(() => undefined)
  }, [])
  useEffect(() => {
    refresh()
    broadcast?.addEventListener('message', refresh)
    return () => broadcast?.removeEventListener('message', refresh)
  }, [refresh])
  const update: Update = useCallback(async apply => {
    if (damagedRef.current) throw new Error(damagedMessage)
    try {
      const value = await transact(apply)
      setProgress(value)
      setProblem('')
      broadcast?.postMessage('changed')
      // Ask for persistent storage once, after real engagement, so the browser
      // sees a reason to protect this origin's data.
      if (!persistenceRequested && hasProgress(value)) {
        persistenceRequested = true
        void requestPersistence().then(setDurability)
      }
    } catch (error) {
      setProblem('That change could not be saved. Try again.')
      // Keep the updater's own error so callers can distinguish a conflict
      // (for example a restore) from a generic storage failure.
      throw error instanceof Error ? error : new Error('Progress could not be saved.')
    }
  }, [])
  const recordBackup = useCallback(async () => {
    const next = { ...await readMeta(), lastBackupAt: Date.now() }
    await writeMeta(next)
    setMeta(next)
    broadcast?.postMessage('changed')
  }, [])
  const dismissBackupReminder = useCallback(async () => {
    const next = { ...await readMeta(), reminderDismissedAt: Date.now() }
    await writeMeta(next)
    setMeta(next)
    broadcast?.postMessage('changed')
  }, [])
  return { progress, problem, refresh, update, durability, meta, damaged, recordBackup, dismissBackupReminder }
}
