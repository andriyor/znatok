// Legend from the manual pages with part symbols and codes (PDF pp. 3–5).
// Footprints of multi-pin parts are read off the manual's circuit drawings (one grid step = one stud).
export type Kind =
  | 'washer' | 'wire' | 'battery' | 'lamp' | 'led' | 'motor' | 'switch' | 'button' | 'reed'
  | 'resistor' | 'photo' | 'touch' | 'cap' | 'varcap' | 'piezo' | 'speaker' | 'mic' | 'antenna'
  | 'npn' | 'pnp' | 'rheostat' | 'music' | 'alarm' | 'space' | 'amp' | 'fm' | 'hfamp'
  | 'meter' | 'diode' | 'seg7' | 'scr'

export type Pin = { name: string; at: [number, number] }

export type Part = {
  code: number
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

const p = (code: number, kind: Kind, color: string, extra: Partial<Part> = {}): Part => ({
  code, kind, color, ...extra,
})

const BLUE = '#2f6fd6', PINK = '#d63a7a', GREEN = '#2f9a4a', YELLOW = '#e8b21c', RED = '#d23b2b'
const pin = (name: string, x: number, y: number): Pin => ({ name, at: [x, y] })

export const PARTS: Part[] = [
  p(1, 'washer', BLUE, { pins: [pin('', 0, 0)] }),
  p(2, 'wire', BLUE),
  p(3, 'wire', BLUE),
  p(4, 'wire', BLUE),
  p(5, 'wire', BLUE),
  p(6, 'wire', BLUE),
  p(7, 'wire', BLUE),
  p(11, 'piezo', YELLOW, { farads: 0.02e-6 }),
  p(12, 'touch', YELLOW),
  p(13, 'reed', GREEN),
  p(14, 'button', GREEN),
  p(15, 'switch', GREEN),
  p(16, 'photo', PINK),
  p(17, 'led', PINK, { ledColor: '#ff2a2a' }),
  p(18, 'lamp', PINK, { ohms: 8 }),
  p(19, 'battery', PINK),
  p(20, 'speaker', PINK, { ohms: 8 }),
  p(21, 'music', BLUE, {
    shape: 'rect', pins: [pin('HLD', 0, 0), pin('+', 1, 0), pin('TRG', 2, 0), pin('−', 0, 1), pin('OUT', 2, 1)],
  }),
  p(22, 'alarm', PINK, {
    shape: 'rect', pins: [pin('IN1', 0, 0), pin('IN2', 1, 0), pin('IN3', 2, 0), pin('−', 0, 1), pin('OUT', 2, 1)],
  }),
  p(23, 'space', GREEN, {
    shape: 'rect', pins: [pin('+', 0, 0), pin('OUT', 2, 0), pin('IN1', 0, 1), pin('−', 1, 1), pin('IN2', 2, 1)],
  }),
  p(24, 'motor', PINK, { ohms: 5 }),
  p(25, 'antenna', PINK, { ohms: 4 }), // the antenna coil; also the coil of book 1's lesson 8
  p(26, 'led', GREEN, { ledColor: '#2aff5a' }),
  p(27, 'lamp', PINK, { ohms: 30 }),
  p(28, 'mic', PINK, { ohms: 2000 }),
  p(29, 'amp', YELLOW, {
    shape: 'rect', pins: [pin('FIL', 0, 0), pin('+', 1, 0), pin('IN', 0, 1), pin('−', 0, 2), pin('OUT', 1, 2)],
  }),
  p(30, 'resistor', YELLOW, { ohms: 100 }),
  p(31, 'resistor', YELLOW, { ohms: 1_000 }),
  p(32, 'resistor', YELLOW, { ohms: 5_100 }),
  p(33, 'resistor', YELLOW, { ohms: 10_000 }),
  p(34, 'resistor', YELLOW, { ohms: 100_000 }),
  p(40, 'cap', GREEN, { farads: 0.02e-6 }),
  p(41, 'cap', GREEN, { farads: 0.1e-6 }),
  p(42, 'cap', GREEN, { farads: 10e-6 }),
  p(43, 'cap', GREEN, { farads: 100e-6 }),
  p(44, 'cap', GREEN, { farads: 470e-6 }),
  p(50, 'hfamp', RED, {
    shape: 'tri', pins: [pin('IN', 0, 0), pin('M', 0, 1), pin('E', 0, 2), pin('OUT', 1, 1)],
  }),
  p(51, 'pnp', GREEN, { shape: 'tri', pins: [pin('B', 0, 1), pin('E', 1, 0), pin('C', 1, 2)] }),
  p(52, 'npn', RED, { shape: 'tri', pins: [pin('B', 0, 1), pin('C', 1, 0), pin('E', 1, 2)] }),
  p(53, 'rheostat', GREEN, {
    shape: 'tri', ohms: 50_000, pins: [pin('A', 0, 0), pin('B', 0, 2), pin('W', 1, 1)],
  }),
  p(54, 'varcap', GREEN, { farads: 300e-12 }),
  p(55, 'fm', BLUE, {
    shape: 'rect', pins: [pin('+', 1, 0), pin('OUT', 1, 1), pin('−', 1, 2)], body: [[0, 0], [0, 2]],
  }),
  // Parts from the 999-circuit kit (book 1 parts list, p. 9).
  p(56, 'meter', PINK, { ohms: 900 }), // galvanometer, 300 µA full scale
  p(57, 'diode', YELLOW),
  p(58, 'seg7', PINK, { // common anode, 330 Ω resistors built in
    shape: 'rect', pins: [pin('A', 0, 0), pin('+', 1, 0), pin('B', 2, 0), pin('F', 0, 1), pin('G', 2, 1),
      pin('E', 0, 2), pin('C', 2, 2), pin('D', 0, 3), pin('DP', 2, 3)],
  }),
  p(59, 'scr', BLUE, { shape: 'tri', pins: [pin('G', 0, 1), pin('A', 1, 0), pin('K', 1, 2)] }),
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
  if (p.ohms && p.kind !== 'speaker' && p.kind !== 'motor' && p.kind !== 'antenna' && p.kind !== 'meter') return si(p.ohms, 'Ω')
  if (p.farads && p.kind !== 'piezo') return p.farads < 1e-9 ? si(p.farads, 'F') : `${+(p.farads / 1e-6).toPrecision(2)}µF`
  return ''
}
