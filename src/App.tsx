import { useEffect, useState } from 'react'
import { DICTS, LangContext, initialLang, useT, type Lang } from './i18n'
import { PRESETS, type PresetId } from './data/presets'
import { PDF_OFFSET } from './data/schemes'
import type { Placed } from './sim'
import { Builder } from './Builder'
import { Book } from './Book'
import { Lessons } from './Lessons'
import { Pdfs } from './Pdfs'
import { PartsTable } from './PartsTable'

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
        <a className="github" href="https://github.com/andriyor/znatok" target="_blank" rel="noreferrer" title="GitHub" aria-label="GitHub">
          <svg width="22" height="22" aria-hidden="true"><use href={`${import.meta.env.BASE_URL}icons.svg#github-icon`} /></svg>
        </a>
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
