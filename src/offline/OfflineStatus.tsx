import { useEffect, useRef, useState } from 'react'

function cachedInstallation(worker: ServiceWorker, repair: boolean) {
  return new Promise<boolean>(resolve => {
    const channel = new MessageChannel()
    const finish = (ready: boolean) => {
      clearTimeout(timeout)
      channel.port1.close()
      resolve(ready)
    }
    const timeout = window.setTimeout(() => finish(false), 30000)
    channel.port1.onmessage = event => {
      const data = event.data as { ready?: boolean } | undefined
      finish(data?.ready === true)
    }
    worker.postMessage({ type: 'VERIFY_OFFLINE_CACHE', repair }, [channel.port2])
  })
}

export function OfflineStatus({ busy, settings }: { busy: boolean; settings: boolean }) {
  const [online, setOnline] = useState(navigator.onLine)
  const [ready, setReady] = useState(false)
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  const [reload, setReload] = useState(false)
  const [issue, setIssue] = useState(false)
  const verify = useRef<(retrying?: boolean) => void>(() => undefined)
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
    let request = 0
    let retries = 0
    let retry: number | undefined
    async function checkCache(retrying = false) {
      const current = ++request
      const worker = workers.controller ?? registration?.active
      if (!worker) return
      // Keep the last verified result on screen while this check runs. Resetting
      // it first flips the status copy back to "Checking…", which reflows the
      // page and can move a control out from under a tap or click that is
      // already in flight (#147). Only a retry the learner asked for shows progress.
      if (retrying) setIssue(false)
      const complete = await cachedInstallation(worker, navigator.onLine).catch(() => false)
      if (open && current === request) { setReady(complete); setIssue(!complete) }
      // A large offline download can outlast the first verification. Re-check while the
      // learner is online instead of leaving a repair stuck on "incomplete".
      if (open && !complete && navigator.onLine && retries < 3) {
        retries += 1
        window.clearTimeout(retry)
        retry = window.setTimeout(() => { if (open) void checkCache() }, 3000)
      }
    }
    verify.current = retrying => void checkCache(retrying)
    // Every first visit passes through "waiting" with no older worker to replace.
    // Only a worker waiting behind an active one is an update (#147).
    function checkWaiting() { if (open) setWaiting(registration?.active ? registration.waiting : null) }
    function observeWorker() {
      installing?.removeEventListener('statechange', checkWaiting)
      installing = registration?.installing ?? undefined
      installing?.addEventListener('statechange', checkWaiting)
      checkWaiting()
    }
    function controllerChanged() {
      if (starting) setReload(true)
      starting = true
      void checkCache()
      checkWaiting()
    }
    function checkUpdate() {
      void checkCache()
      if (navigator.onLine && registration) void registration.update().catch(() => undefined)
    }
    function visible() { if (document.visibilityState === 'visible') checkUpdate() }
    workers.addEventListener('controllerchange', controllerChanged)
    window.addEventListener('focus', checkUpdate)
    window.addEventListener('online', checkUpdate)
    window.addEventListener('offline', checkUpdate)
    document.addEventListener('visibilitychange', visible)
    workers.register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' }).then(result => {
      if (!open) return
      registration = result
      result.addEventListener('updatefound', observeWorker)
      observeWorker()
      return workers.ready.then(() => { if (open) void checkCache() })
    }).catch(() => { if (open) setIssue(true) })
    return () => {
      open = false
      window.clearTimeout(retry)
      workers.removeEventListener('controllerchange', controllerChanged)
      window.removeEventListener('focus', checkUpdate)
      window.removeEventListener('online', checkUpdate)
      window.removeEventListener('offline', checkUpdate)
      document.removeEventListener('visibilitychange', visible)
      registration?.removeEventListener('updatefound', observeWorker)
      installing?.removeEventListener('statechange', checkWaiting)
    }
  }, [])

  useEffect(() => { if (settings) verify.current() }, [settings])

  useEffect(() => {
    if (reload && !busy) location.reload()
  }, [reload, busy])

  return <>
    {!online && <p className="notice offline-notice" role="status">Offline · {ready ? 'Study activities are available.' : 'Reconnect to finish downloading the app.'}</p>}
    {waiting && !busy && <div className="notice toast" role="status">An update is ready. <button className="action secondary" onClick={() => waiting.postMessage('ACTIVATE_READY_UPDATE')}>Apply update</button></div>}
    {settings && <section className="panel"><h2>Install and use offline</h2>
      <p>In Safari, use Share, then Add to Home Screen. Turn on Open as Web App if the option appears.</p>
      <p className="offline-status" role="status">{ready ? 'Ready for offline study on this installation.' : issue ? 'Offline download is incomplete. Connect to download the missing files.' : 'Checking and downloading files for offline study.'}</p>
      {issue && online && <button className="action secondary" onClick={() => verify.current(true)}>Retry offline download</button>}
    </section>}
  </>
}
