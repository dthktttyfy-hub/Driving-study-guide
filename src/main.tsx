import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ErrorBoundary } from './ErrorBoundary'
import { curriculum } from './curriculum'
import { downloadRescue } from './state/rescue'
import './style.css'

/** Plain fallback markup: no App, feature or curriculum-data imports. */
function RescueFallback({ version }: { version: number }) {
  const [problem, setProblem] = useState('')
  async function download() {
    setProblem('')
    if (await downloadRescue(version) === 'unreadable') setProblem('Progress could not be read')
  }
  return <section className="panel stack" role="alert">
    <h1>Something went wrong</h1>
    <p>Your saved progress has not been deleted.</p>
    <p className="stack">
      <button className="action" onClick={() => location.reload()}>Reload</button>
      <button className="action secondary" onClick={() => void download()}>Download my progress</button>
      <button className="action secondary" onClick={() => { location.hash = 'today'; location.reload() }}>Back to Today</button>
    </p>
    {problem && <p role="status">{problem}</p>}
  </section>
}

createRoot(document.getElementById('root')!).render(<StrictMode>
  <ErrorBoundary fallback={() => <RescueFallback version={curriculum.version} />}>
    <App />
  </ErrorBoundary>
</StrictMode>)
