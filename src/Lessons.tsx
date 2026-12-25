import { useState } from 'react'
import { useT } from './i18n'
import { PART } from './data/parts'
import type { PresetId } from './data/presets'
import { LESSONS } from './data/lessons'

export function Lessons({ openPreset }: { openPreset: (id: PresetId) => void }) {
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
