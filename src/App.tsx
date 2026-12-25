import { useMemo, useState } from 'react'
import { Board3D } from './Board3D'
import { PARTS, PART, isSimulated, spanOf } from './data/parts'
import { PRESETS } from './data/presets'
import { PDF_OFFSET, SCHEMES, TOTAL_PDF_PAGES, pageImage } from './data/schemes'
import { simulate, type Env, type Placed, type Pt } from './sim'

type Tab = 'build' | 'book' | 'parts'

export default function App() {
  const [tab, setTab] = useState<Tab>('build')
  const [parts, setParts] = useState<Placed[]>(PRESETS[1])
  const [preset, setPreset] = useState<number | null>(1)
  const [bookPage, setBookPage] = useState(PDF_OFFSET + 1)

  const openPreset = (n: number) => { setParts(PRESETS[n]); setPreset(n); setTab('build') }
  const openPage = (pdfPage: number) => { setBookPage(pdfPage); setTab('book') }

  return (
    <div className="app">
      <header>
        <h1>Знаток <small>320 схем</small></h1>
        <nav>
          {([['build', 'Конструктор 3D'], ['book', 'Схемы и книга'], ['parts', 'Детали']] as const).map(([t, label]) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>
          ))}
        </nav>
      </header>
      {tab === 'build' && (
        <Builder parts={parts} preset={preset}
          setParts={(p, edit = true) => { setParts(p); if (edit) setPreset(null) }}
          openPreset={openPreset} openPage={openPage} />
      )}
      {tab === 'book' && <Book page={bookPage} setPage={setBookPage} openPreset={openPreset} />}
      {tab === 'parts' && <PartsTable />}
    </div>
  )
}

type Mode = { type: 'play' } | { type: 'place'; code: number } | { type: 'erase' }

function Builder({ parts, preset, setParts, openPreset, openPage }: {
  parts: Placed[]; preset: number | null
  setParts: (p: Placed[], edit?: boolean) => void; openPreset: (n: number) => void; openPage: (p: number) => void
}) {
  const [env, setEnv] = useState<Env>({ magnet: false, light: true })
  const [mode, setMode] = useState<Mode>({ type: 'play' })
  const [pending, setPending] = useState<Pt | null>(null)
  const [hint, setHint] = useState('')
  const result = useMemo(() => simulate(parts, env), [parts, env])

  const onPoint = (pt: Pt) => {
    if (mode.type !== 'place') return
    if (!pending) { setPending(pt); setHint('Выберите вторую клемму'); return }
    const dx = pt[0] - pending[0], dy = pt[1] - pending[1]
    const span = spanOf(mode.code)
    if (dx === 0 && dy === 0) { setPending(null); setHint(''); return }
    if ((dx !== 0 && dy !== 0) || Math.max(Math.abs(dx), Math.abs(dy)) !== span) {
      setHint(`Деталь ${mode.code} занимает ${span + 1} клеммы по прямой`)
      return
    }
    setParts([...parts, { id: crypto.randomUUID(), code: mode.code, a: pending, b: pt }])
    setPending(null)
    setHint('')
  }

  const onPart = (id: string) => {
    if (mode.type === 'erase') return setParts(parts.filter((p) => p.id !== id))
    const kind = PART[parts.find((p) => p.id === id)!.code].kind
    if (kind === 'switch' || kind === 'button') {
      setParts(parts.map((p) => (p.id === id ? { ...p, on: !p.on } : p)), false)
    }
  }

  const scheme = preset ? SCHEMES.find((s) => s.n === preset) : null
  const palette = PARTS.filter((p) => isSimulated(p.code))

  return (
    <main className="builder">
      <aside>
        <section>
          <h3>Схемы из книги</h3>
          <div className="chips">
            {Object.keys(PRESETS).map(Number).map((n) => (
              <button key={n} className={preset === n ? 'active' : ''} title={SCHEMES.find((s) => s.n === n)?.title}
                onClick={() => { openPreset(n); setPending(null) }}>{n}</button>
            ))}
          </div>
          {scheme && (
            <p className="muted">
              <b>{scheme.n}. {scheme.title}</b><br />
              <a href="#" onClick={(e) => { e.preventDefault(); openPage(scheme.page + PDF_OFFSET) }}>стр. {scheme.page} в книге →</a>
            </p>
          )}
        </section>
        <section>
          <h3>Режим</h3>
          <div className="chips">
            <button className={mode.type === 'play' ? 'active' : ''} onClick={() => { setMode({ type: 'play' }); setPending(null) }}>Играть</button>
            <button className={mode.type === 'erase' ? 'active' : ''} onClick={() => { setMode({ type: 'erase' }); setPending(null) }}>Удалять</button>
            <button onClick={() => { setParts([]); setPending(null) }}>Очистить</button>
          </div>
          <p className="muted">
            {mode.type === 'play' && 'Нажмите на выключатель, чтобы замкнуть его. Вращайте доску мышью.'}
            {mode.type === 'erase' && 'Нажмите на деталь, чтобы убрать её.'}
            {mode.type === 'place' && (hint || `Нажмите на две клеммы для детали ${mode.code}.`)}
          </p>
        </section>
        <section>
          <h3>Добавить деталь</h3>
          <div className="palette">
            {palette.map((p) => (
              <button key={p.code} className={mode.type === 'place' && mode.code === p.code ? 'active' : ''}
                onClick={() => { setMode({ type: 'place', code: p.code }); setPending(null); setHint('') }}>
                <span className="code" style={{ background: p.color }}>{p.code}</span>{p.name}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>Окружение</h3>
          <label><input type="checkbox" checked={env.magnet} onChange={(e) => setEnv({ ...env, magnet: e.target.checked })} /> Магнит у геркона</label>
          <label><input type="checkbox" checked={env.light} onChange={(e) => setEnv({ ...env, light: e.target.checked })} /> Светло (для фоторезистора)</label>
        </section>
        <section>
          <h3>Токи</h3>
          {result.short && <p className="warn">Короткое замыкание батареи! Разомкните цепь.</p>}
          <table className="currents">
            <tbody>
              {parts.filter((p) => result.parts[p.id] && PART[p.code].kind !== 'battery').map((p) => (
                <tr key={p.id}><td>{p.code}</td><td>{PART[p.code].name}</td><td>{(Math.abs(result.parts[p.id].current) * 1000).toFixed(0)} мА</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </aside>
      <div className="stage">
        <Board3D parts={parts} result={result} env={env} pending={pending} onPoint={onPoint} onPart={onPart} />
      </div>
    </main>
  )
}

function Book({ page, setPage, openPreset }: { page: number; setPage: (p: number) => void; openPreset: (n: number) => void }) {
  const [q, setQ] = useState('')
  const list = SCHEMES.filter((s) => `${s.n} ${s.title}`.toLowerCase().includes(q.toLowerCase()))
  const manualPage = page - PDF_OFFSET
  const onPage = SCHEMES.filter((s) => s.page === manualPage)

  return (
    <main className="book">
      <aside>
        <input type="search" placeholder="Поиск: лампа, светодиод, 120…" value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="muted">{list.length} из {SCHEMES.length}</p>
        <ul className="schemes">
          {list.map((s) => (
            <li key={s.n} className={s.page === manualPage ? 'active' : ''} onClick={() => setPage(s.page + PDF_OFFSET)}>
              <span className="n">{s.n}</span> {s.title} <span className="muted">с. {s.page}</span>
              {PRESETS[s.n] && <button className="mini" onClick={(e) => { e.stopPropagation(); openPreset(s.n) }}>3D</button>}
            </li>
          ))}
        </ul>
      </aside>
      <div className="viewer">
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button>
          <span>{manualPage >= 1 ? `Стр. ${manualPage}` : 'Вступление'} · PDF {page}/{TOTAL_PDF_PAGES}</span>
          <button disabled={page >= TOTAL_PDF_PAGES} onClick={() => setPage(page + 1)}>→</button>
          {onPage.length > 0 && <span className="muted">Схемы {onPage[0].n}–{onPage.at(-1)!.n}</span>}
        </div>
        <img src={pageImage(page)} alt={`Страница ${page}`} />
      </div>
    </main>
  )
}

function PartsTable() {
  return (
    <main className="parts">
      <table>
        <thead><tr><th>Код</th><th>Название</th><th>Клемм</th><th>В симуляторе</th></tr></thead>
        <tbody>
          {PARTS.map((p) => (
            <tr key={p.code}>
              <td><span className="code" style={{ background: p.color }}>{p.code}</span></td>
              <td>{p.name}</td>
              <td>{p.code === 1 ? 1 : spanOf(p.code) + 1}</td>
              <td>{isSimulated(p.code) ? '✓' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
