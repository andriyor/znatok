import { createContext, useContext } from 'react'
import { en, type Dict } from './en'
import { uk } from './uk'

export type Lang = 'uk' | 'en'
export const DICTS: Record<Lang, Dict> = { uk, en }

const parse = (raw: string) => Object.fromEntries(raw.trim().split('\n').map((l) => {
  const [n, title] = l.split('|')
  return [Number(n), title]
})) as Record<number, string>
const titles: Record<Lang, Record<number, string>> = { uk: parse(uk.schemes), en: parse(en.schemes) }

export const initialLang = (): Lang => {
  const saved = localStorage.getItem('lang')
  if (saved === 'uk' || saved === 'en') return saved
  return navigator.language.startsWith('uk') ? 'uk' : 'en'
}

export const LangContext = createContext<Lang>('uk')

/** Current language's strings, plus circuit titles by number. */
export function useT() {
  const lang = useContext(LangContext)
  return { ...DICTS[lang], title: (n: number) => titles[lang][n] ?? '', lang }
}
