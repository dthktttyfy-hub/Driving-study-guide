import { encodeBackup } from './backup.ts'
import { emptyProgress } from './model.ts'
import type { Progress } from './model.ts'
import { localStudyDay } from '../study/review.ts'

/**
 * Download whatever the browser has stored as the 'student' record, without
 * React or the curriculum, so a crash or a damaged record can still be rescued.
 */
export async function downloadRescue(curriculumVersion: number): Promise<'downloaded' | 'unreadable'> {
  try {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress') }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'Progress storage could not be opened.'))
    })
    try {
      const record = await new Promise<unknown>((resolve, reject) => {
        const transaction = database.transaction('progress', 'readonly')
        const request = transaction.objectStore('progress').get('student')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(new Error(request.error?.message ?? 'Progress storage could not be read.'))
      })
      const at = Date.now()
      const file = new File(
        [encodeBackup((record ?? emptyProgress()) as Progress, curriculumVersion, at)],
        'road-ready-sd-progress-rescue-' + localStudyDay(at) + '.json',
        { type: 'application/json' },
      )
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
      return 'downloaded'
    } finally { database.close() }
  } catch {
    return 'unreadable'
  }
}
