import { useT } from './i18n'
import { PARTS, studCount } from './data/parts'

export function PartsTable() {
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
