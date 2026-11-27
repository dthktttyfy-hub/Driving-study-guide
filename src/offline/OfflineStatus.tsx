import { useEffect, useState } from 'react'

export function OfflineStatus({ busy, settings }: { busy: boolean; settings: boolean }) {
  const [online, setOnline] = useState(navigator.onLine)
  const [ready, setReady] = useState(false)
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  const [reload, setReload] = useState(false)
  const [issue, setIssue] = useState(false)
  useEffect(() => {
    function network() { setOnline(navigator.onLine) }
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    return () => {
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
    }
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const workers = navigator.serviceWorker
    let starting = !!workers.controller
    let registration: ServiceWorkerRegistration | undefined
    let installing: ServiceWorker | undefined
    let open = true
    function checkWaiting() { if (open) setWaiting(registration?.waiting ?? null) }
    function observeWorker() {
      installing?.removeEventListener('statechange', checkWaiting)
      installing = registration?.installing ?? undefined
      installing?.addEventListener('statechange', checkWaiting)
      checkWaiting()
    }
    function controllerChanged() {
      if (starting) setReload(true)
      starting = true
      setReady(true)
      checkWaiting()
    }
    function checkUpdate() {
      if (navigator.onLine && registration) void registration.update().catch(() => undefined)
    }
    workers.addEventListener('controllerchange', controllerChanged)
    window.addEventListener('focus', checkUpdate)
    workers.register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' }).then(result => {
      if (!open) return
      registration = result
      result.addEventListener('updatefound', observeWorker)
      observeWorker()
      return workers.ready.then(() => { if (open) setReady(true) })
    }).catch(() => { if (open) setIssue(true) })
    return () => {
      open = false
      workers.removeEventListener('controllerchange', controllerChanged)
      window.removeEventListener('focus', checkUpdate)
      registration?.removeEventListener('updatefound', observeWorker)
      installing?.removeEventListener('statechange', checkWaiting)
    }
  }, [])

  useEffect(() => {
    if (reload && !busy) location.reload()
  }, [reload, busy])

  return <>
    {!online && <p className="notice" role="status">Offline · {ready ? 'Study activities are available.' : 'Reconnect to finish downloading the app.'}</p>}
    {waiting && !busy && <div className="notice" role="status">An update is ready. <button className="action secondary" onClick={() => waiting.postMessage('ACTIVATE_READY_UPDATE')}>Apply update</button></div>}
    {settings && <section className="panel"><h2>Install and use offline</h2>
      <p>In Safari, use Share, then Add to Home Screen. Turn on Open as Web App if the option appears.</p>
      <p role="status">{ready ? 'Ready for offline study on this installation.' : issue ? 'Offline download failed. Reopen while connected to try again.' : 'Open the installed app while connected to finish its first download.'}</p>
    </section>}
  </>
}
