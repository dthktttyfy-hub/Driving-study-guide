import { useEffect, useMemo, useRef, useState } from 'react'
import { parseRoute } from '../routing'
import { curriculum } from '../curriculum'
import type { Progress } from '../state/model'
import { canResume } from './session'
import { chapterForPage, clampPage, manualPageImages, manualPageScan, manualWindow, type ManualText } from './manual'

const chapters = curriculum.sections

const pdfPath = import.meta.env.BASE_URL + 'manual/driver-license-manual-2025-english.pdf'
const pdfName = 'driver-license-manual-2025-english.pdf'
const firstPage = manualWindow.first

export function ManualReader({ progress, resume }: { progress: Progress; resume: () => void }) {
  const [text, setText] = useState<ManualText | null>(null)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState<number>(() => clampPage(parseRoute(location.hash).manualPage ?? manualWindow.first, manualWindow.pageCount))
  const resumable = !!progress.run && canResume(progress.run)

  const pageRef = useRef(page)
  useEffect(() => { pageRef.current = page }, [page])

  // The canonical link is always a printed page. Replacing the entry rather than
  // pushing means Back after paging returns to the screen that opened the reader.
  useEffect(() => {
    const canonical = '#learn/manual/' + page
    if (location.hash !== canonical) history.replaceState(null, '', canonical)
  }, [page])

  useEffect(() => {
    const openRequestedPage = () => {
      const target = parseRoute(location.hash).manualPage
      if (location.hash.split('/')[1] !== 'manual') return
      const requested = target === undefined ? pageRef.current : clampPage(target, manualWindow.pageCount)
      const canonical = '#learn/manual/' + requested
      if (location.hash !== canonical) history.replaceState(null, '', canonical)
      setPage(requested)
    }
    openRequestedPage()
    window.addEventListener('hashchange', openRequestedPage)
    return () => window.removeEventListener('hashchange', openRequestedPage)
  }, [])

  useEffect(() => {
    let live = true
    import('../curriculum/manual-text.json')
      .then(module => { if (live) setText(module.default) })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [])

  const total = text?.pages.length ?? manualWindow.pageCount
  const lines = useMemo(() => text?.pages.find(entry => entry.page === page)?.lines ?? [], [text, page])
  const heading = chapterForPage(page, chapters)
  const pageImage = manualPageImages[page]
  const go = (target: number) => setPage(clampPage(target, total))

  return <div className="stack manual-reader">
    <header className="stack">
      <p className="eyebrow">THE ORIGINAL SOURCE</p>
      <h1>Read the full manual</h1>
      <p className="muted">{curriculum.source.title} · {curriculum.source.edition}. Every lesson in Road Ready SD cites these printed pages.</p>
    </header>

    <section className="panel stack">
      <p className="eyebrow">COMPLETE PDF</p>
      <h2>Open the official manual</h2>
      <p className="muted">The edition pinned in this curriculum, {curriculum.source.edition}. The file matches the state download byte for byte.</p>
      <div className="manual-actions">
        <a className="action" href={pdfPath + '#page=' + page} target="_blank" rel="noreferrer">Open the PDF</a>
        <a className="action secondary" href={pdfPath} download={pdfName}>Download the PDF</a>
        <a className="action secondary" href={curriculum.source.url} target="_blank" rel="noreferrer">Official state download</a>
      </div>
      <p className="source">On an iPhone, Download saves the file to Files, where it opens in Books or Preview. Open the PDF shows it in a new tab next to your study tab.</p>
    </section>

    <section className="panel stack">
      <div className="manual-page-head">
        <p className="eyebrow">READ IN THE APP</p>
        <p className="source">{heading} · manual page {page} of {total}</p>
      </div>
      {failed ? <p>The page text could not be loaded. Open the PDF above, or check your connection and reload.</p>
        : !text ? <p className="muted">Loading the manual pages…</p>
        : <>
          <div className="manual-pager">
            <button className="action secondary" onClick={() => go(page - 1)} disabled={page <= firstPage}>Previous page</button>
            <label className="manual-jump">Page
              <select value={page} onChange={event => go(Number(event.target.value))} aria-label="Manual page">
                {text.pages.map(entry => <option key={entry.page} value={entry.page}>
                  {entry.page} · {chapterForPage(entry.page, chapters)}
                </option>)}
              </select>
            </label>
            <button className="action secondary" onClick={() => go(page + 1)} disabled={page >= total}>Next page</button>
          </div>
          <article className="manual-page" aria-label={`Manual page ${page}`}>
            {pageImage && <img className="manual-page-scan" {...manualPageScan} src={import.meta.env.BASE_URL + 'manual/pages/page-' + page + '.jpg'} alt={pageImage} />}
            {lines.length ? lines.map((line, index) => typeof line === 'string'
              ? <p key={index}>{line}</p>
              : <table className="manual-table" key={index}>
                  {line.caption && <caption>{line.caption}</caption>}
                  <thead><tr>{line.headers.map((header, column) => <th key={column} scope="col">{header}</th>)}</tr></thead>
                  <tbody>{line.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, column) => column === 0
                    ? <th key={column} scope="row">{cell}</th>
                    : <td key={column}>{cell}</td>)}</tr>)}</tbody>
                </table>)
              : !pageImage && <p className="muted">This page is a full-page image in the PDF. Open the PDF above to read it.</p>}
          </article>
          <p className="source">Excerpted from the {curriculum.source.title}, {curriculum.source.edition}. Text is reproduced for study and review.</p>
        </>
      }
    </section>

    <div className="manual-actions">
      <a className="action secondary" href="#learn">Back to Learn</a>
      {resumable && <button className="action" onClick={resume}>Resume your activity</button>}
    </div>
  </div>
}
