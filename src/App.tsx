import { useEffect, useMemo, useState } from 'react'
import { Mic, Speaker } from './audio'
import { Board3D } from './Board3D'
import { PARTS, PART, isMultiPin, studCount, spanOf } from './data/parts'
import { COLS, PRESETS, ROWS } from './data/presets'
import { LESSONS } from './data/lessons'
import { PDF_OFFSET, SCHEMES, TOTAL_PDF_PAGES, pageImage } from './data/schemes'
import { Engine, SAMPLE_RATE, pinsOf, type Env, type Levels, type Placed, type Pt } from './sim'

type Tab = 'build' | 'lessons' | 'book' | 'parts'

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
          {([['build', 'Конструктор 3D'], ['lessons', 'Уроки'], ['book', 'Схемы и книга'], ['parts', 'Детали']] as const).map(([t, label]) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>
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
  parts: Placed[]; preset: number | null
  setParts: (p: Placed[], edit?: boolean) => void; openPreset: (n: number) => void; openPage: (p: number) => void
}) {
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
    try { await m.start(); setMic(m) } catch { m.close(); setHint('Нет доступа к микрофону') }
  }
  useEffect(() => () => mic?.close(), [mic])

  const onPoint = (pt: Pt) => {
    if (mode.type !== 'place') return
    const add = (p: Omit<Placed, 'id'>) => setParts([...parts, { id: crypto.randomUUID(), ...p }])
    if (isMultiPin(mode.code)) {
      const p = { code: mode.code, a: pt, rot, flip, pos: 0.5 }
      if (!pinsOf({ id: '', ...p }).every(inBoard)) return setHint('Деталь не помещается на доске здесь')
      add(p)
      return setHint('')
    }
    if (!pending) { setPending(pt); setHint('Выберите вторую клемму'); return }
    const dx = pt[0] - pending[0], dy = pt[1] - pending[1]
    const span = spanOf(mode.code)
    if (dx === 0 && dy === 0) { setPending(null); setHint(''); return }
    if ((dx !== 0 && dy !== 0) || Math.max(Math.abs(dx), Math.abs(dy)) !== span) {
      setHint(`Деталь ${mode.code} занимает ${span + 1} клеммы по прямой`)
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

  const scheme = preset ? SCHEMES.find((s) => s.n === preset) : null
  const adjustable = parts.filter((p) => ['rheostat', 'varcap'].includes(PART[p.code].kind))
  const kinds = new Set(parts.map((p) => PART[p.code].kind))
  const placingChip = mode.type === 'place' && isMultiPin(mode.code)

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
            {mode.type === 'play' && 'Выключатель — щелчок, кнопку 14 — удерживать. На FM-микросхеме: T — поиск станции, R — сброс. Вращайте доску мышью.'}
            {mode.type === 'erase' && 'Нажмите на деталь, чтобы убрать её.'}
            {mode.type === 'place' && (hint || (placingChip
              ? `Нажмите на клемму для угла детали ${mode.code}.`
              : `Нажмите на две клеммы для детали ${mode.code}.`))}
          </p>
          {placingChip && (
            <div className="chips">
              <button onClick={() => setRot((rot + 1) % 4)}>Повернуть ⟳ {rot * 90}°</button>
              <button className={flip ? 'active' : ''} onClick={() => setFlip(!flip)}>Отразить</button>
            </div>
          )}
        </section>
        <section>
          <h3>Звук и окружение</h3>
          <label><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Звук динамика</label>
          <label><input type="checkbox" checked={!!mic} onChange={() => void toggleMic()} /> Настоящий микрофон (для 28)</label>
          <div className="chips">
            <button onClick={() => engine.clapNow()}>👏 Хлопок</button>
          </div>
          <label><input type="checkbox" checked={env.magnet} onChange={(e) => setEnv({ ...env, magnet: e.target.checked })} /> Магнит у геркона</label>
          <label><input type="checkbox" checked={env.light} onChange={(e) => setEnv({ ...env, light: e.target.checked })} /> Светло (фоторезистор)</label>
          {kinds.has('touch') && <label><input type="checkbox" checked={env.touch} onChange={(e) => setEnv({ ...env, touch: e.target.checked })} /> Палец на сенсоре</label>}
          {kinds.has('motor') && <label><input type="checkbox" checked={env.spin} onChange={(e) => setEnv({ ...env, spin: e.target.checked })} /> Дуть на вентилятор (мотор как генератор)</label>}
          {adjustable.map((p) => (
            <label key={p.id}>{p.code} {PART[p.code].kind === 'rheostat' ? 'движок' : 'настройка'}
              <input type="range" min={0} max={1} step={0.01} value={p.pos ?? 0.5} onChange={(e) => update(p.id, { pos: Number(e.target.value) })} />
            </label>
          ))}
        </section>
        <section>
          <h3>Добавить деталь</h3>
          <div className="palette">
            {PARTS.map((p) => (
              <button key={p.code} className={mode.type === 'place' && mode.code === p.code ? 'active' : ''}
                onClick={() => { setMode({ type: 'place', code: p.code }); setPending(null); setHint('') }}>
                <span className="code" style={{ background: p.color }}>{p.code}</span>{p.name}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>Токи</h3>
          {levels.short && <p className="warn">Короткое замыкание батареи! Разомкните цепь.</p>}
          <table className="currents">
            <tbody>
              {parts.filter((p) => levels.parts[p.id] && PART[p.code].kind !== 'battery').map((p) => (
                <tr key={p.id}><td>{p.code}</td><td>{PART[p.code].name}</td><td>{(levels.parts[p.id].current * 1000).toFixed(1)} мА</td></tr>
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

function Lessons({ openPreset }: { openPreset: (n: number) => void }) {
  const [i, setI] = useState(0)
  const l = LESSONS[i]
  return (
    <main className="book lessons">
      <aside>
        <ul className="schemes">
          {LESSONS.map((x, k) => (
            <li key={x.n} className={k === i ? 'active' : ''} onClick={() => setI(k)}>{x.title}</li>
          ))}
        </ul>
      </aside>
      <article className="lesson">
        <p className="muted">К разделу учебника физики: «{l.section}»</p>
        <h2>{l.title}</h2>
        <div className="chips">
          {l.parts.map((c) => <span key={c} className="code" title={PART[c].name} style={{ background: PART[c].color }}>{c}</span>)}
        </div>
        {l.theory.map((t) => <p key={t}>{t}</p>)}
        {l.formulas && <ul className="formulas">{l.formulas.map((f) => <li key={f}>{f}</li>)}</ul>}
        {l.history && <p className="history"><b>Историческая справка.</b> {l.history}</p>}
        <h3>Вопросы</h3>
        {l.qa.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <h3>Попробуйте в 3D</h3>
        <ul className="try">
          {l.tryIt.map((t) => (
            <li key={t.task}>
              {t.preset && <button className="mini" onClick={() => openPreset(t.preset!)}>Схема {t.preset}</button>} {t.task}
            </li>
          ))}
        </ul>
        <p className="muted">По книге «Знаток. Практические занятия по физике», занятие № {l.n}.</p>
      </article>
    </main>
  )
}

function PartsTable() {
  return (
    <main className="parts">
      <table>
        <thead><tr><th>Код</th><th>Название</th><th>Клемм</th></tr></thead>
        <tbody>
          {PARTS.map((p) => (
            <tr key={p.code}>
              <td><span className="code" style={{ background: p.color }}>{p.code}</span></td>
              <td>{p.name}</td>
              <td>{studCount(p.code)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
