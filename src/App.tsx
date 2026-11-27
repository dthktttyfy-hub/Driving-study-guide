import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

export const screens = [
  ['today', 'Today', 'M12 2 3 10v11h6v-7h6v7h6V10z'],
  ['learn', 'Learn', 'M3 5h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H3zM21 5h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z'],
  ['practice', 'Practice', 'm13 2-9 12h7l-1 8 10-12h-7z'],
  ['test', 'Test', 'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12h8m-8 4h5'],
  ['progress', 'Progress', 'M4 20h16M6 16v-4m6 4V8m6 8V4'],
  ['settings', 'Settings', 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],
] as const
export type Screen = typeof screens[number][0]

export function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
}

function currentScreen(): Screen {
  return screens.find(([id]) => location.hash === '#' + id)?.[0] ?? 'today'
}

export function Shell({ children, screen }: { children: ReactNode; screen: Screen }) {
  return <>
    <a className="skip" href="#main-content">Skip to content</a>
    <header className="site-header"><div className="frame masthead">
      <a className="brand" href="#today"><span className="brand-mark"><Icon path="M5 20 9 4m10 16L15 4m-3 2v2m0 3v2m0 3v2" /></span>Road Ready <b>SD</b></a>
      <a className="icon-button" href="#settings" aria-label="Settings" aria-current={screen === 'settings' ? 'page' : undefined}><Icon path={screens[5][2]} /></a>
    </div></header>
    <main className="frame main" id="main-content" tabIndex={-1}>{children}</main>
    <nav className="site-nav" aria-label="Main"><div className="frame nav-inner">
      {screens.slice(0, 5).map(([id, label, path]) => <a key={id} href={'#' + id} aria-current={screen === id ? 'page' : undefined}><Icon path={path} /><span>{label}</span></a>)}
    </div></nav>
  </>
}

export function useScreen() {
  const [screen, setScreen] = useState(currentScreen)
  useEffect(() => {
    function change() {
      if (location.hash === '#main-content') return
      setScreen(currentScreen())
      document.getElementById('main-content')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return screen
}

export function App() {
  const screen = useScreen()
  const name = screens.find(([id]) => id === screen)?.[1]
  return <Shell screen={screen}><section className="hero"><p className="eyebrow">SOUTH DAKOTA DRIVER PREP</p><h1>{screen === 'today' ? 'Road Ready SD' : name}</h1><p>Build confidence one drive at a time.</p></section></Shell>
}
