import { useState } from 'react'
import { conceptsById, curriculum } from '../curriculum'
import { backupLimit, decodeBackup, encodeBackup, hasProgress, isProgressChangedError, restoreCompatible, restoreProgress, revisionOf } from '../state/backup.ts'
import { downloadRescue } from '../state/rescue.ts'
import { localStudyDay } from '../study/review'
import type { StudyFeature, Tools } from '../study/types'

type Preview = ReturnType<typeof decodeBackup> & { pausedActivityUpdated: boolean; confirmedRev: number }

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function Backup(tools: Tools) {
  const [preview, setPreview] = useState<Preview>()
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const replacing = hasProgress(tools.progress)

  async function exportFile() {
    setProblem('')
    setMessage('')
    const at = Date.now()
    const file = new File([encodeBackup(tools.progress, curriculum.version, at)], 'road-ready-sd-progress-' + localStudyDay(at) + '.json', { type: 'application/json' })
    try {
      const data = { files: [file] }
      if (navigator.canShare?.(data)) {
        await navigator.share(data)
        await tools.backup.recordBackup().catch(() => undefined)
        return
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
    download(file)
    await tools.backup.recordBackup().catch(() => undefined)
    setMessage('Backup download started. In Files, move the file to iCloud Drive or On My iPhone if needed.')
  }

  async function inspect(file: File) {
    setPreview(undefined)
    setProblem('')
    setMessage('')
    setBusy(true)
    try {
      if (file.size > backupLimit) throw new Error('This file is too large to be a Road Ready SD backup.')
      const decoded = decodeBackup(await file.text(), curriculum.version)
      const compatible = restoreCompatible(decoded.progress, id => conceptsById.get(id)?.revision)
      setPreview({ savedAt: decoded.savedAt, ...compatible, confirmedRev: revisionOf(tools.progress) })
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The backup could not be read.')
    } finally { setBusy(false) }
  }

  async function rescue() {
    setProblem('')
    setMessage('')
    if (await downloadRescue(curriculum.version) === 'unreadable') setProblem('Progress could not be read')
  }

  async function restore() {
    if (!preview) return
    setBusy(true)
    setProblem('')
    try {
      await tools.update(current => restoreProgress(current, preview))
      setPreview(undefined)
      setMessage('Progress restored from the saved backup.')
    } catch (error) {
      if (isProgressChangedError(error)) {
        setPreview(undefined)
        setProblem('Your progress changed while this file was open. Choose the backup file again to restore it.')
      } else {
        setProblem('The file could not be restored. Check your progress and try again.')
      }
    } finally { setBusy(false) }
  }

  return <section className="stack settings-backup">
    <section className="panel stack" aria-label="Back up progress"><div><h2>Back Up Progress</h2><p>Choose Save to Files, then select iCloud Drive or On My iPhone. A backup is a snapshot. You can recover study and exam history, rewards, and saved lessons, exams, game activities, Story Mode trips, and your driving profile as of the day you saved it.</p>
      <p className="muted">Storage: {tools.backup.durability === 'persisted' ? 'Protected from automatic clearing.' : 'This browser may clear your progress if the app is unused. Add Road Ready SD to your Home Screen and keep a backup.'}</p>
      <p className="muted">Last backup: {tools.backup.meta.lastBackupAt !== undefined ? new Date(tools.backup.meta.lastBackupAt).toLocaleDateString() : 'No backup yet'}</p>
      {tools.backup.damaged && <p role="alert">Saved progress looks damaged. Download it and keep the file safe before making changes.</p>}</div>
      <button className="action" disabled={busy} onClick={() => void exportFile()}>Back Up Progress</button>
      {tools.backup.damaged && <button className="action secondary" disabled={busy} onClick={() => void rescue()}>Download damaged progress</button>}
    </section>
    <section className="panel stack" aria-label="Restore from backup"><div><h2>Restore from Backup</h2><p>Choose a Road Ready SD backup from Files. If the file is in iCloud Drive, download it before going offline.</p></div>
      <input aria-label="Choose a backup file" type="file" accept=".json,application/json" disabled={busy} onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void inspect(file)
      }} />
      {preview && <div className="feedback stack"><div><h3>Backup from {new Date(preview.savedAt).toLocaleString()}</h3>
        <p>{preview.progress.completed.length} completed activities and {preview.progress.attempts.length} saved answers.</p>
        {preview.pausedActivityUpdated && <p>The saved activity uses an older curriculum. Your study history and rewards are still included.</p>}
        {replacing && <p>This will replace progress currently on this device.</p>}</div>
        <button className="action" disabled={busy} onClick={() => void restore()}>{replacing ? 'Replace progress with backup' : 'Restore saved progress'}</button>
        <button className="action secondary" disabled={busy} onClick={() => setPreview(undefined)}>Cancel</button></div>}
      {message && <p role="status">{message}</p>}
      {problem && <p role="alert">{problem}</p>}
    </section>
  </section>
}

export default { id: 'backup', section: 'settings', title: 'Progress backup', View: Backup } satisfies StudyFeature
