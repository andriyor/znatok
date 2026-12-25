import { useEffect, useMemo, useState } from 'react'
import { useT } from './i18n'
import { Mic, Speaker } from './audio'
import { Board3D } from './Board3D'
import type { Carry } from './carry'
import { PARTS, PART } from './data/parts'
import { PRESETS, isFigure, type PresetId } from './data/presets'
import { PDF_OFFSET, SCHEMES } from './data/schemes'
import { Engine, SAMPLE_RATE, type Env, type Levels, type Placed } from './sim'

const ENV0: Env = { magnet: false, light: true, touch: false, spin: false }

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

export function Builder({ parts, preset, setParts, openPreset, openPage }: {
  parts: Placed[]; preset: string | null
  setParts: (p: Placed[], edit?: boolean) => void; openPreset: (id: PresetId) => void; openPage: (p: number) => void
}) {
  const t = useT()
  const [env, setEnv] = useState<Env>(ENV0)
  const [carry, setCarry] = useState<Carry | null>(null)
  const [hint, setHint] = useState('')
  const [sound, setSound] = useState(false)
  const [mic, setMic] = useState<Mic | null>(null)
  const { engine, levels } = useEngine(parts, env, sound, mic)

  const toggleMic = async () => {
    if (mic) { mic.close(); setMic(null); return }
    const m = new Mic()
    try { await m.start(); setMic(m) } catch { m.close(); setHint(t.ui.noMic) }
  }
  useEffect(() => () => mic?.close(), [mic])

  const onDrop = (p: Placed) => setParts(p.id === 'ghost'
    ? [...parts, { ...p, id: crypto.randomUUID() }]
    : parts.map((q) => (q.id === p.id ? p : q)))
  const onRemove = (id: string) => setParts(parts.filter((p) => p.id !== id))

  const update = (id: string, patch: Partial<Placed>) => setParts(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)), false)

  const onPart = (id: string) => {
    const p = parts.find((q) => q.id === id)!
    if (PART[p.code].kind === 'switch') update(id, { on: !p.on })
  }

  const scheme = preset ? SCHEMES.find((s) => String(s.n) === preset) : null
  const figure = preset && isFigure(preset) ? preset : null
  const adjustable = parts.filter((p) => ['rheostat', 'varcap'].includes(PART[p.code].kind))
  const kinds = new Set(parts.map((p) => PART[p.code].kind))

  return (
    <main className="builder">
      <aside>
        <section>
          <h3>{t.ui.fromBook}</h3>
          <div className="chips">
            {Object.keys(PRESETS).filter((id) => !isFigure(id)).map((id) => (
              <button key={id} className={preset === id ? 'active' : ''} title={t.title(Number(id))}
                onClick={() => { openPreset(id); setCarry(null) }}>{id}</button>
            ))}
          </div>
          <h3>{t.ui.figures}</h3>
          <div className="chips">
            {Object.keys(PRESETS).filter(isFigure).map((id) => (
              <button key={id} className={preset === id ? 'active' : ''} title={t.figures[id]}
                onClick={() => { openPreset(id); setCarry(null) }}>{id}</button>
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
            <button onClick={() => { setParts([]); setCarry(null) }}>{t.ui.clear}</button>
          </div>
          <p className="muted">{hint || (carry ? t.ui.carryHint(carry.code) : t.ui.playHint)}</p>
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
              <button key={p.code} className={carry && !carry.base && carry.code === p.code ? 'active' : ''}
                onPointerDown={(e) => {
                  e.currentTarget.releasePointerCapture(e.pointerId) // let a touch drag reach the board
                  setCarry({ code: p.code, rot: 0, flip: false, drag: true, x: e.clientX, y: e.clientY }); setHint('')
                }}>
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
        <Board3D parts={parts} levels={levels} env={env} carry={carry} setCarry={setCarry} onDrop={onDrop} onRemove={onRemove} onPart={onPart}
          onHold={(id, on) => update(id, { on })} onAction={(id, name) => engine.action(id, name)} />
      </div>
    </main>
  )
}
