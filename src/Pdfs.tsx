import { useState } from 'react'
import { useT } from './i18n'

const PDFS = ['znatok-320.pdf', 'znatok-999-book-1.pdf'] as const

/** The original manuals in the browser's own PDF viewer. */
export function Pdfs() {
  const t = useT()
  const [file, setFile] = useState<(typeof PDFS)[number]>(PDFS[0])
  return (
    <main className="pdfs">
      <div className="chips">
        {PDFS.map((f, i) => (
          <button key={f} className={file === f ? 'active' : ''} onClick={() => setFile(f)}>{t.ui.pdfNames[i]}</button>
        ))}
        <span className="muted">{t.ui.scanNote}</span>
      </div>
      <iframe key={file} src={`${import.meta.env.BASE_URL}books/${file}`} title={t.ui.pdfNames[PDFS.indexOf(file)]} />
    </main>
  )
}
