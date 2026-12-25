import { useState } from 'react'
import { useT } from './i18n'
import { PRESETS, type PresetId } from './data/presets'
import { PDF_OFFSET, SCHEMES, TOTAL_PDF_PAGES, pageImage } from './data/schemes'

export function Book({ page, setPage, openPreset }: { page: number; setPage: (p: number) => void; openPreset: (id: PresetId) => void }) {
  const t = useT()
  const [q, setQ] = useState('')
  const list = SCHEMES.filter((s) => `${s.n} ${t.title(s.n)}`.toLowerCase().includes(q.toLowerCase()))
  const manualPage = page - PDF_OFFSET
  const onPage = SCHEMES.filter((s) => s.page === manualPage)

  return (
    <main className="book">
      <aside>
        <input type="search" placeholder={t.ui.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="muted">{t.ui.of(list.length, SCHEMES.length)} · {t.ui.scanNote}</p>
        <ul className="schemes">
          {list.map((s) => (
            <li key={s.n} className={s.page === manualPage ? 'active' : ''} onClick={() => setPage(s.page + PDF_OFFSET)}>
              <span className="n">{s.n}</span> {t.title(s.n)} <span className="muted">{t.ui.pageShort} {s.page}</span>
              {PRESETS[s.n] && <button className="mini" onClick={(e) => { e.stopPropagation(); openPreset(s.n) }}>3D</button>}
            </li>
          ))}
        </ul>
      </aside>
      <div className="viewer">
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button>
          <span>{manualPage >= 1 ? t.ui.page(manualPage) : t.ui.intro} · PDF {page}/{TOTAL_PDF_PAGES}</span>
          <button disabled={page >= TOTAL_PDF_PAGES} onClick={() => setPage(page + 1)}>→</button>
          {onPage.length > 0 && <span className="muted">{t.ui.schemesRange(onPage[0].n, onPage.at(-1)!.n)}</span>}
        </div>
        <img src={pageImage(page)} alt={t.ui.page(page)} />
      </div>
    </main>
  )
}
