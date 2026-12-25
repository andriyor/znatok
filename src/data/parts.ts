// Legend from manual pages "Условные обозначения и цифровые коды" (PDF pp. 3–5).
// Footprints of multi-pin parts are read off the manual's circuit drawings (one grid step = one stud).
export type Kind =
  | 'washer' | 'wire' | 'battery' | 'lamp' | 'led' | 'motor' | 'switch' | 'button' | 'reed'
  | 'resistor' | 'photo' | 'touch' | 'cap' | 'varcap' | 'piezo' | 'speaker' | 'mic' | 'antenna'
  | 'npn' | 'pnp' | 'rheostat' | 'music' | 'alarm' | 'space' | 'amp' | 'fm' | 'hfamp'

export type Pin = { name: string; at: [number, number] }

export type Part = {
  code: number
  name: string
  kind: Kind
  color: string
  ohms?: number
  farads?: number
  ledColor?: string
  /** Multi-pin parts: pin positions relative to the anchor stud (0,0). */
  pins?: Pin[]
  /** Extra body points (no stud) that the body must cover, e.g. the FM chip's button column. */
  body?: [number, number][]
  shape?: 'rect' | 'tri'
}

const p = (code: number, name: string, kind: Kind, color: string, extra: Partial<Part> = {}): Part => ({
  code, name, kind, color, ...extra,
})

const BLUE = '#2f6fd6', PINK = '#d63a7a', GREEN = '#2f9a4a', YELLOW = '#e8b21c', RED = '#d23b2b'
const pin = (name: string, x: number, y: number): Pin => ({ name, at: [x, y] })

export const PARTS: Part[] = [
  p(1, 'Шайба (с 1 соединительной клеммой)', 'washer', BLUE, { pins: [pin('', 0, 0)] }),
  p(2, 'Провод с 2 клеммами', 'wire', BLUE),
  p(3, 'Провод с 3 клеммами', 'wire', BLUE),
  p(4, 'Провод с 4 клеммами', 'wire', BLUE),
  p(5, 'Провод с 5 клеммами', 'wire', BLUE),
  p(6, 'Провод с 6 клеммами', 'wire', BLUE),
  p(7, 'Провод с 7 клеммами', 'wire', BLUE),
  p(11, 'Пьезоизлучатель', 'piezo', YELLOW, { farads: 0.02e-6 }),
  p(12, 'Сенсорная пластина', 'touch', YELLOW),
  p(13, 'Геркон (магнитоуправляемый контакт)', 'reed', GREEN),
  p(14, 'Кнопочный выключатель', 'button', GREEN),
  p(15, 'Выключатель', 'switch', GREEN),
  p(16, 'Фоторезистор', 'photo', PINK),
  p(17, 'Красный светодиод', 'led', PINK, { ledColor: '#ff2a2a' }),
  p(18, 'Лампа 2.5V', 'lamp', PINK, { ohms: 8 }),
  p(19, 'Батареи (3V)', 'battery', PINK),
  p(20, 'Динамик (громкоговоритель)', 'speaker', PINK, { ohms: 8 }),
  p(21, 'Музыкальная ИС', 'music', BLUE, {
    shape: 'rect', pins: [pin('HLD', 0, 0), pin('+', 1, 0), pin('TRG', 2, 0), pin('−', 0, 1), pin('OUT', 2, 1)],
  }),
  p(22, 'Сигнальная ИС', 'alarm', PINK, {
    shape: 'rect', pins: [pin('IN1', 0, 0), pin('IN2', 1, 0), pin('IN3', 2, 0), pin('−', 0, 1), pin('OUT', 2, 1)],
  }),
  p(23, 'ИС "Звездные войны"', 'space', GREEN, {
    shape: 'rect', pins: [pin('+', 0, 0), pin('OUT', 2, 0), pin('IN1', 0, 1), pin('−', 1, 1), pin('IN2', 2, 1)],
  }),
  p(24, 'Электромотор', 'motor', PINK, { ohms: 5 }),
  p(25, 'Антенна', 'antenna', PINK, { ohms: 2 }),
  p(26, 'Зеленый светодиод', 'led', GREEN, { ledColor: '#2aff5a' }),
  p(27, 'Лампа 6V', 'lamp', PINK, { ohms: 30 }),
  p(28, 'Микрофон', 'mic', PINK, { ohms: 2000 }),
  p(29, 'Усилитель мощности', 'amp', YELLOW, {
    shape: 'rect', pins: [pin('FIL', 0, 0), pin('+', 1, 0), pin('IN', 0, 1), pin('−', 0, 2), pin('OUT', 1, 2)],
  }),
  p(30, 'Резистор 100 Ом', 'resistor', YELLOW, { ohms: 100 }),
  p(31, 'Резистор 1 кОм', 'resistor', YELLOW, { ohms: 1_000 }),
  p(32, 'Резистор 5.1 кОм', 'resistor', YELLOW, { ohms: 5_100 }),
  p(33, 'Резистор 10 кОм', 'resistor', YELLOW, { ohms: 10_000 }),
  p(34, 'Резистор 100 кОм', 'resistor', YELLOW, { ohms: 100_000 }),
  p(40, 'Конденсатор 0.02 мкФ', 'cap', GREEN, { farads: 0.02e-6 }),
  p(41, 'Конденсатор 0.1 мкФ', 'cap', GREEN, { farads: 0.1e-6 }),
  p(42, 'Конденсатор электролитический 10 мкФ', 'cap', GREEN, { farads: 10e-6 }),
  p(43, 'Конденсатор электролитический 100 мкФ', 'cap', GREEN, { farads: 100e-6 }),
  p(44, 'Конденсатор электролитический 470 мкФ', 'cap', GREEN, { farads: 470e-6 }),
  p(50, 'Усилитель высокой частоты', 'hfamp', RED, {
    shape: 'tri', pins: [pin('IN', 0, 0), pin('M', 0, 1), pin('E', 0, 2), pin('OUT', 1, 1)],
  }),
  p(51, 'PNP-транзистор', 'pnp', GREEN, { shape: 'tri', pins: [pin('B', 0, 1), pin('E', 1, 0), pin('C', 1, 2)] }),
  p(52, 'NPN-транзистор', 'npn', RED, { shape: 'tri', pins: [pin('B', 0, 1), pin('C', 1, 0), pin('E', 1, 2)] }),
  p(53, 'Реостат (переменный резистор) 50 кОм', 'rheostat', GREEN, {
    shape: 'tri', ohms: 50_000, pins: [pin('A', 0, 0), pin('B', 0, 2), pin('W', 1, 1)],
  }),
  p(54, 'Переменный конденсатор', 'varcap', GREEN, { farads: 300e-12 }),
  p(55, 'Высокочастотная ИС FM-диапазона', 'fm', BLUE, {
    shape: 'rect', pins: [pin('+', 1, 0), pin('OUT', 1, 1), pin('−', 1, 2)], body: [[0, 0], [0, 2]],
  }),
]

export const PART = Object.fromEntries(PARTS.map((x) => [x.code, x])) as Record<number, Part>

export const isMultiPin = (code: number) => !!PART[code].pins

/** Grid steps a two-pin part covers: wire N spans N-1, every other block spans 2. */
export const spanOf = (code: number) => (PART[code].kind === 'wire' ? code - 1 : 2)

export const studCount = (code: number) => PART[code].pins?.length ?? spanOf(code) + 1

/** Value printed on the piece, as on the kit's labels. */
export function valueText(code: number): string {
  const p = PART[code]
  const si = (v: number, unit: string) => {
    const [d, s] = v >= 1e3 ? [1e3, 'k'] : v >= 1 ? [1, ''] : v >= 1e-6 ? [1e-6, 'µ'] : [1e-12, 'p']
    return `${+(v / d).toPrecision(3)}${s}${unit}`
  }
  if (p.kind === 'lamp') return code === 27 ? '6V' : '2.5V'
  if (p.kind === 'battery') return '3V'
  if (p.ohms && p.kind !== 'speaker' && p.kind !== 'motor' && p.kind !== 'antenna') return si(p.ohms, 'Ω')
  if (p.farads && p.kind !== 'piezo') return p.farads < 1e-9 ? si(p.farads, 'F') : `${+(p.farads / 1e-6).toPrecision(2)}µF`
  return ''
}
