import type { Page } from '@playwright/test'
import type { Progress } from '../../src/state/model'

/**
 * The app can reload once when a service worker takes control right after a
 * navigation. These helpers retry across that reload so a seed or read is not
 * lost to a destroyed execution context.
 */
async function resilient<T>(action: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await action()
    } catch (error) {
      const message = String(error)
      const destroyed = /Execution context was destroyed|most likely because of a navigation/.test(message)
      if (!destroyed || attempt >= 3) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

export function seedProgress(page: Page, progress: Progress) {
  return resilient(() => page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'student')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'IndexedDB write failed'))
    })
    database.close()
    const channel = new BroadcastChannel('road-ready-progress')
    channel.postMessage('changed')
    channel.close()
  }, progress))
}

/** Seed the local metadata record beside the progress record. */
export function seedMeta(page: Page, meta: { lastBackupAt?: number; reminderDismissedAt?: number }) {
  return resilient(() => page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'meta')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'IndexedDB write failed'))
    })
    database.close()
    const channel = new BroadcastChannel('road-ready-progress')
    channel.postMessage('changed')
    channel.close()
  }, meta))
}

export function readStoredRun(page: Page) {
  return resilient(() => page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    return await new Promise(resolve => {
      const transaction = database.transaction('progress', 'readonly')
      const get = transaction.objectStore('progress').get('student')
      get.onsuccess = () => resolve((get.result as { run: unknown }).run)
    })
  }))
}
