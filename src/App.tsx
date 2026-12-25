import { useEffect, useMemo, useState } from 'react'
import { DICTS, LangContext, initialLang, useT, type Lang } from './i18n'
import { Mic, Speaker } from './audio'
import { Board3D } from './Board3D'
import { PARTS, PART, isMultiPin, studCount, spanOf } from './data/parts'
import { COLS, PRESETS, ROWS, isFigure, type PresetId } from './data/presets'
import { LESSONS } from './data/lessons'
import { PDF_OFFSET, SCHEMES, TOTAL_PDF_PAGES, pageImage } from './data/schemes'
import { Engine, SAMPLE_RATE, pinsOf, type Env, type Levels, type Placed, type Pt } from './sim'

type Tab = 'build' | 'lessons' | 'book' | 'pdf' | 'parts'

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  useEffect(() => {
    localStorage.setItem('lang', lang)
    document.documentElement.lang = lang
    document.title = `${DICTS[lang].ui.brand} — ${DICTS[lang].ui.schemesCount}`
  }, [lang])
  return (
    <LangContext.Provider value={lang}>
      <Shell setLang={setLang} />
    </LangContext.Provider>
  )
}

function Shell({ setLang }: { setLang: (l: Lang) => void }) {
  const t = useT()
  const [tab, setTab] = useState<Tab>('build')
  const [parts, setParts] = useState<Placed[]>(PRESETS[1])
  const [preset, setPreset] = useState<string | null>('1')
  const [bookPage, setBookPage] = useState(PDF_OFFSET + 1)

  const openPreset = (id: PresetId) => { setParts(PRESETS[id]); setPreset(String(id)); setTab('build') }
  const openPage = (pdfPage: number) => { setBookPage(pdfPage); setTab('book') }

  return (
    <div className="app">
      <header>
        <h1>{t.ui.brand} <small>{t.ui.schemesCount}</small></h1>
        <nav>
          {(['build', 'lessons', 'book', 'pdf', 'parts'] as const).map((k) => (
            <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t.ui.tabs[k]}</button>
          ))}
        </nav>
        <nav className="lang" aria-label="Language">
          {(Object.keys(DICTS) as Lang[]).map((l) => (
            <button key={l} className={t.lang === l ? 'active' : ''} title={DICTS[l].ui.lang} lang={l}
              onClick={() => setLang(l)}>{l === 'uk' ? 'UA' : 'EN'}</button>
          ))}
        </nav>
      </header>
      {tab === 'build' && (
        <Builder parts={parts} preset={preset}
          setParts={(p, edit = true) => { setParts(p); if (edit) setPreset(null) }}
          openPreset={openPreset} openPage={openPage} />
      )}
      {tab === 'lessons' && <Lessons openPreset={openPreset} />}
      {tab === 'book' && <Book page={bookPage} setPage={setBookPage} openPreset={openPreset} />}
      {tab === 'pdf' && <Pdfs />}
      {tab === 'parts' && <PartsTable />}
    </div>
  )
}

type Mode = { type: 'play' } | { type: 'place'; code: number } | { type: 'erase' }
const ENV0: Env = { magnet: false, light: true, touch: false, spin: false }
const inBoard = ([x, y]: Pt) => x >= 0 && y >= 0 && x < COLS && y < ROWS

/** Runs the circuit in real time; returns averaged levels ~10 times a second. */
function useEngine(parts: Placed[], env: Env, sound: boolean, mic: Mic | null) {
  const engine = useMemo(() => new Engine(), [])
  const [levels, setLevels] = useState<Levels>({ parts: {}, short: false })
  useEffect(() => { engine.load(parts, env) }, [engine, parts, env])
  useEffect(() => { engine.setMic(mic?.sample ?? null) }, [engine, mic])
  useEffect(() => {
    const speaker = sound ? new Speaker() : null
    let last = performance.now(), lastLevels = last, raf = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000) // after a stall, skip ahead rather than catch up
      last = now
      mic?.refresh()
      engine.step(Math.round(dt * SAMPLE_RATE))
      const samples = engine.pullAudio()
      speaker?.push(samples)
      if (now - lastLevels > 100) { setLevels(engine.levels()); lastLevels = now }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); speaker?.close() }
  }, [engine, sound, mic])
  return { engine, levels }
}

function Builder({ parts, preset, setParts, openPreset, openPage }: {
  parts: Placed[]; preset: string | null
  setParts: (p: Placed[], edit?: boolean) => void; openPreset: (id: PresetId) => void; openPage: (p: number) => void
}) {
  const t = useT()
  const [env, setEnv] = useState<Env>(ENV0)
  const [mode, setMode] = useState<Mode>({ type: 'play' })
  const [pending, setPending] = useState<Pt | null>(null)
  const [hint, setHint] = useState('')
  const [rot, setRot] = useState(0)
  const [flip, setFlip] = useState(false)
  const [sound, setSound] = useState(false)
  const [mic, setMic] = useState<Mic | null>(null)
  const { engine, levels } = useEngine(parts, env, sound, mic)

  const toggleMic = async () => {
    if (mic) { mic.close(); setMic(null); return }
    const m = new Mic()
    try { await m.start(); setMic(m) } catch { m.close(); setHint(t.ui.noMic) }
  }
  useEffect(() => () => mic?.close(), [mic])

  const onPoint = (pt: Pt) => {
    if (mode.type !== 'place') return
    const add = (p: Omit<Placed, 'id'>) => setParts([...parts, { id: crypto.randomUUID(), ...p }])
    if (isMultiPin(mode.code)) {
      const p = { code: mode.code, a: pt, rot, flip, pos: 0.5 }
      if (!pinsOf({ id: '', ...p }).every(inBoard)) return setHint(t.ui.noFit)
      add(p)
      return setHint('')
    }
    if (!pending) { setPending(pt); setHint(t.ui.secondStud); return }
    const dx = pt[0] - pending[0], dy = pt[1] - pending[1]
    const span = spanOf(mode.code)
    if (dx === 0 && dy === 0) { setPending(null); setHint(''); return }
    if ((dx !== 0 && dy !== 0) || Math.max(Math.abs(dx), Math.abs(dy)) !== span) {
      setHint(t.ui.span(mode.code, span + 1))
      return
    }
    add({ code: mode.code, a: pending, b: pt, ...(PART[mode.code].kind === 'varcap' && { pos: 0.5 }) })
    setPending(null)
    setHint('')
  }

  const update = (id: string, patch: Partial<Placed>) => setParts(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)), false)

  const onPart = (id: string) => {
    if (mode.type === 'erase') return setParts(parts.filter((p) => p.id !== id))
    const p = parts.find((q) => q.id === id)!
    if (PART[p.code].kind === 'switch') update(id, { on: !p.on })
  }

  const scheme = preset ? SCHEMES.find((s) => String(s.n) === preset) : null
  const figure = preset && isFigure(preset) ? preset : null
  const adjustable = parts.filter((p) => ['rheostat', 'varcap'].includes(PART[p.code].kind))
  const kinds = new Set(parts.map((p) => PART[p.code].kind))
  const placingChip = mode.type === 'place' && isMultiPin(mode.code)

  return (
    <main className="builder">
      <aside>
        <section>
          <h3>{t.ui.fromBook}</h3>
          <div className="chips">
            {Object.keys(PRESETS).filter((id) => !isFigure(id)).map((id) => (
              <button key={id} className={preset === id ? 'active' : ''} title={t.title(Number(id))}
                onClick={() => { openPreset(id); setPending(null) }}>{id}</button>
            ))}
          </div>
          <h3>{t.ui.figures}</h3>
          <div className="chips">
            {Object.keys(PRESETS).filter(isFigure).map((id) => (
              <button key={id} className={preset === id ? 'active' : ''} title={t.figures[id]}
                onClick={() => { openPreset(id); setPending(null) }}>{id}</button>
            ))}
          </div>
          {figure && <p className="muted"><b>{t.ui.figure(figure)}. {t.figures[figure]}</b></p>}
          {scheme && (
            <p className="muted">
              <b>{scheme.n}. {t.title(scheme.n)}</b><br />
              <a href="#" onClick={(e) => { e.preventDefault(); openPage(scheme.page + PDF_OFFSET) }}>{t.ui.pageInBook(scheme.page)}</a>
            </p>
          )}
        </section>
        <section>
          <h3>{t.ui.mode}</h3>
          <div className="chips">
            <button className={mode.type === 'play' ? 'active' : ''} onClick={() => { setMode({ type: 'play' }); setPending(null) }}>{t.ui.play}</button>
            <button className={mode.type === 'erase' ? 'active' : ''} onClick={() => { setMode({ type: 'erase' }); setPending(null) }}>{t.ui.erase}</button>
            <button onClick={() => { setParts([]); setPending(null) }}>{t.ui.clear}</button>
          </div>
          <p className="muted">
            {mode.type === 'play' && t.ui.playHint}
            {mode.type === 'erase' && t.ui.eraseHint}
            {mode.type === 'place' && (hint || (placingChip
              ? t.ui.placeChip(mode.code)
              : t.ui.placeTwo(mode.code)))}
          </p>
          {placingChip && (
            <div className="chips">
              <button onClick={() => setRot((rot + 1) % 4)}>{t.ui.rotate} ⟳ {rot * 90}°</button>
              <button className={flip ? 'active' : ''} onClick={() => setFlip(!flip)}>{t.ui.flip}</button>
            </div>
          )}
        </section>
        <section>
          <h3>{t.ui.soundEnv}</h3>
          <label><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> {t.ui.sound}</label>
          <label><input type="checkbox" checked={!!mic} onChange={() => void toggleMic()} /> {t.ui.realMic}</label>
          <div className="chips">
            <button onClick={() => engine.clapNow()}>{t.ui.clap}</button>
          </div>
          <label><input type="checkbox" checked={env.magnet} onChange={(e) => setEnv({ ...env, magnet: e.target.checked })} /> {t.ui.magnet}</label>
          <label><input type="checkbox" checked={env.light} onChange={(e) => setEnv({ ...env, light: e.target.checked })} /> {t.ui.light}</label>
          {kinds.has('touch') && <label><input type="checkbox" checked={env.touch} onChange={(e) => setEnv({ ...env, touch: e.target.checked })} /> {t.ui.touch}</label>}
          {kinds.has('motor') && <label><input type="checkbox" checked={env.spin} onChange={(e) => setEnv({ ...env, spin: e.target.checked })} /> {t.ui.spin}</label>}
          {adjustable.map((p) => (
            <label key={p.id}>{p.code} {PART[p.code].kind === 'rheostat' ? t.ui.wiper : t.ui.tuning}
              <input type="range" min={0} max={1} step={0.01} value={p.pos ?? 0.5} onChange={(e) => update(p.id, { pos: Number(e.target.value) })} />
            </label>
          ))}
        </section>
        <section>
          <h3>{t.ui.addPart}</h3>
          <div className="palette">
            {PARTS.map((p) => (
              <button key={p.code} className={mode.type === 'place' && mode.code === p.code ? 'active' : ''}
                onClick={() => { setMode({ type: 'place', code: p.code }); setPending(null); setHint('') }}>
                <span className="code" style={{ background: p.color }}>{p.code}</span>{t.parts[p.code]}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>{t.ui.currents}</h3>
          {levels.short && <p className="warn">{t.ui.short}</p>}
          <table className="currents">
            <tbody>
              {parts.filter((p) => levels.parts[p.id] && PART[p.code].kind !== 'battery').map((p) => (
                <tr key={p.id}><td>{p.code}</td><td>{t.parts[p.code]}</td><td>{(levels.parts[p.id].current * 1000).toFixed(1)} {t.ui.mA}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </aside>
      <div className="stage">
        <Board3D parts={parts} levels={levels} env={env} pending={pending} onPoint={onPoint} onPart={onPart}
          onHold={(id, on) => update(id, { on })} onAction={(id, name) => engine.action(id, name)} />
      </div>
    </main>
  )
}

function Book({ page, setPage, openPreset }: { page: number; setPage: (p: number) => void; openPreset: (id: PresetId) => void }) {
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

function Lessons({ openPreset }: { openPreset: (id: PresetId) => void }) {
  const t = useT()
  const [i, setI] = useState(0)
  const { n, parts, presets } = LESSONS[i]
  const l = t.lessons[n]
  return (
    <main className="book lessons">
      <aside>
        <ul className="schemes">
          {LESSONS.map((x, k) => (
            <li key={x.n} className={k === i ? 'active' : ''} onClick={() => setI(k)}>{t.lessons[x.n].title}</li>
          ))}
        </ul>
      </aside>
      <article className="lesson">
        <p className="muted">{t.ui.textbookSection}: «{l.section}»</p>
        <h2>{l.title}</h2>
        <div className="chips">
          {parts.map((c) => <span key={c} className="code" title={t.parts[c]} style={{ background: PART[c].color }}>{c}</span>)}
        </div>
        {l.theory.map((x) => <p key={x}>{x}</p>)}
        {l.formulas && <ul className="formulas">{l.formulas.map((f) => <li key={f}>{f}</li>)}</ul>}
        {l.history && <p className="history"><b>{t.ui.history}</b> {l.history}</p>}
        <h3>{t.ui.questions}</h3>
        {l.qa.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <h3>{t.ui.tryIt}</h3>
        <ul className="try">
          {l.tasks.map((task, k) => (
            <li key={task}>
              {presets[k] !== null && presets[k] !== undefined && (
                <button className="mini" onClick={() => openPreset(presets[k]!)}>
                  {typeof presets[k] === 'string' ? t.ui.figure(presets[k] as string) : t.ui.scheme(presets[k] as number)}
                </button>
              )} {task}
            </li>
          ))}
        </ul>
        <p className="muted">{t.ui.lessonSource(n)}</p>
      </article>
    </main>
  )
}

const PDFS = ['znatok-320.pdf', 'znatok-999-book-1.pdf'] as const

/** The original manuals in the browser's own PDF viewer. */
function Pdfs() {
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

function PartsTable() {
  const t = useT()
  return (
    <main className="parts">
      <table>
        <thead><tr><th>{t.ui.code}</th><th>{t.ui.name}</th><th>{t.ui.studs}</th></tr></thead>
        <tbody>
          {PARTS.map((p) => (
            <tr key={p.code}>
              <td><span className="code" style={{ background: p.color }}>{p.code}</span></td>
              <td>{t.parts[p.code]}</td>
              <td>{studCount(p.code)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
