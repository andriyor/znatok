import { pointsOf, type Placed, type Pt } from '../sim'
import { isMultiPin } from './parts'

export const COLS = 10, ROWS = 8

// Circuits traced from the manual's drawings (grid units = studs). Each is centered on the board.
// Two-pin rows: [part, a, b] with a→b = battery −→+, LED anode→cathode, motor +→−.
// Multi-pin rows: [part, anchor, { rot, flip, pos }] — the anchor is the footprint's (0,0) stud.
type Opts = { rot?: number; flip?: boolean; pos?: number; over?: Pt[] }
type Row = [number, Pt, Pt, Opts?] | [number, Pt, Opts?]

// Part codes by name (see data/parts.ts), so the rows read as circuits. W2…W7: wires with 2…7 snaps.
const W2 = 2, W3 = 3, W4 = 4, W5 = 5, W6 = 6, W7 = 7, PIEZO = 11, TOUCH = 12, REED = 13, BUTTON = 14,
  SWITCH = 15, PHOTO = 16, RED_LED = 17, LAMP_2V5 = 18, BATTERY = 19, SPEAKER = 20, MUSIC = 21, ALARM = 22, SPACE = 23,
  MOTOR = 24, COIL = 25, GREEN_LED = 26, LAMP_6V = 27, AMP = 29, R100 = 30, R1K = 31, R5K1 = 32, R10K = 33,
  R100K = 34, C20N = 40, C100N = 41, C10U = 42, C470U = 44, HF_AMP = 50, PNP = 51, NPN = 52, RHEOSTAT = 53,
  VARCAP = 54, FM = 55, METER = 56, DIODE = 57, SEG7 = 58, SCR = 59

const loop = (top: Row[], left: Row, right: Row, bottom: Row[]): Row[] => [left, right, ...bottom, ...top]

const lampOrMotor = (code: number, contact: number): Row[] =>
  loop(
    [[W2, [0, 0], [1, 0]], code === MOTOR ? [MOTOR, [3, 0], [1, 0]] : [code, [1, 0], [3, 0]], [W2, [3, 0], [4, 0]]],
    [W3, [0, 0], [0, 2]],
    [BATTERY, [4, 2], [4, 0]],
    [[W2, [0, 2], [1, 2]], [contact, [1, 2], [3, 2]], [W2, [3, 2], [4, 2]]],
  )

const ledLoop = (reversed: boolean): Row[] =>
  loop(
    [[W2, [0, 0], [1, 0]], [LAMP_2V5, [1, 0], [3, 0]], [W2, [3, 0], [4, 0]]],
    reversed ? [RED_LED, [0, 2], [0, 0]] : [RED_LED, [0, 0], [0, 2]],
    [BATTERY, [4, 2], [4, 0]],
    [[W2, [0, 2], [1, 2]], [SWITCH, [1, 2], [3, 2]], [W2, [3, 2], [4, 2]]],
  )

/** LED + 100 Ω on top, battery right, contact at the bottom (pages 65). */
const ledResistor = (contact: number, leds: Row[]): Row[] => [
  [W2, [0, 0], [1, 0]], [R100, [1, 0], [3, 0]], [W2, [3, 0], [4, 0]], ...leds,
  [BATTERY, [4, 2], [4, 0]], [W2, [0, 2], [1, 2]], [contact, [1, 2], [3, 2]], [W2, [3, 2], [4, 2]],
]

/** Reed switch in the middle shorts the left part (circuits 10–13). */
const reedPair = (top: Row[], left: Row, wide: boolean): Row[] =>
  wide
    ? [...top, left, [REED, [2, 0], [2, 2]], [BATTERY, [4, 2], [4, 0]], [W3, [0, 2], [2, 2]], [SWITCH, [2, 2], [4, 2]]]
    : [...top, left, [REED, [1, 0], [1, 2]], [BATTERY, [3, 2], [3, 0]], [W2, [0, 2], [1, 2]], [SWITCH, [1, 2], [3, 2]]]

const twoBatteryMotor = (forward: boolean): Row[] => [
  [W2, [0, 0], [1, 0]], forward ? [MOTOR, [1, 0], [3, 0]] : [MOTOR, [3, 0], [1, 0]], [W2, [3, 0], [4, 0]],
  [BATTERY, [0, 0], [0, 2]], [BATTERY, [4, 2], [4, 0]], [W2, [0, 2], [1, 2]], [BUTTON, [1, 2], [3, 2]], [W2, [3, 2], [4, 2]],
]

/** Chip in the lower left, speaker from the + rail to OUT (pages 8, 12). */
const chipBell = (chip: number, extra: Row[]): Row[] => [
  [chip, [0, 2]], [W5, [0, 0], [4, 0]], [W3, [1, 0], [1, 2]], ...extra,
  [W2, [3, 0], [3, 1]], [SPEAKER, [3, 1], [3, 3]], [SWITCH, [4, 0], [4, 2]], [BATTERY, [4, 4], [4, 2]],
  [W2, [2, 3], [3, 3]], [W2, [0, 3], [0, 4]], [W4, [0, 4], [3, 4]], [W2, [3, 4], [4, 4]],
]

const ROWS_BY_SCHEME: Record<string, Row[]> = {
  1: lampOrMotor(LAMP_2V5, SWITCH),
  2: lampOrMotor(LAMP_2V5, REED),
  3: lampOrMotor(MOTOR, SWITCH),
  4: lampOrMotor(MOTOR, REED),
  5: [[BATTERY, [0, 0], [0, 2]], [W3, [0, 2], [2, 2]], [BATTERY, [2, 2], [4, 2]], [SWITCH, [4, 2], [4, 0]], [LAMP_2V5, [0, 0], [2, 0]], [MOTOR, [4, 0], [2, 0]]],
  6: [[LAMP_2V5, [0, 0], [0, 2]], [MOTOR, [2, 0], [2, 2]], [BATTERY, [4, 2], [4, 0]], [W3, [0, 2], [2, 2]], [SWITCH, [2, 2], [4, 2]], [W3, [0, 0], [2, 0]], [W3, [2, 0], [4, 0]]],
  7: ledLoop(false),
  8: ledLoop(true),
  9: [[W2, [0, 0], [0, 1]], [LAMP_2V5, [0, 0], [2, 0]], [BATTERY, [0, 1], [2, 1]]],
  10: reedPair([[W2, [0, 0], [1, 0]], [LAMP_2V5, [1, 0], [3, 0]]], [RED_LED, [0, 0], [0, 2]], false),
  11: reedPair([[W2, [0, 0], [1, 0]], [MOTOR, [3, 0], [1, 0]]], [RED_LED, [0, 0], [0, 2]], false),
  12: reedPair([[W3, [0, 0], [2, 0]], [LAMP_2V5, [2, 0], [4, 0]]], [MOTOR, [0, 0], [0, 2]], true),
  13: reedPair([[W3, [0, 0], [2, 0]], [MOTOR, [4, 0], [2, 0]]], [LAMP_2V5, [0, 0], [0, 2]], true),
  14: twoBatteryMotor(true),
  15: twoBatteryMotor(false),
  16: [[W3, [0, 0], [2, 0]], [MOTOR, [0, 0], [0, 2]], [W2, [0, 2], [0, 3]], [LAMP_2V5, [0, 3], [0, 5]], [BATTERY, [2, 2], [2, 0]], [W2, [2, 2], [2, 3]], [BATTERY, [2, 5], [2, 3]], [W3, [0, 5], [2, 5]]],
  17: [[W6, [0, 0], [5, 0]], [W5, [0, 2], [4, 2]], [BATTERY, [0, 2], [0, 0]], [LAMP_2V5, [2, 0], [2, 2]], [BATTERY, [4, 2], [4, 0]]],
  18: chipBell(MUSIC, [[BUTTON, [2, 0], [2, 2]]]),
  39: chipBell(ALARM, []),
  56: [
    [SPACE, [0, 2]], [W5, [0, 0], [4, 0]], [W3, [0, 0], [0, 2]], [SPEAKER, [2, 0], [2, 2]], [W3, [3, 0], [3, 2]], [BATTERY, [3, 4], [3, 2]],
    [BUTTON, [0, 3], [0, 5]], [W3, [1, 3], [1, 5]], [SWITCH, [2, 3], [2, 5]], [W2, [3, 4], [3, 5]], [W4, [0, 5], [3, 5]],
  ],
  119: [
    [R5K1, [0, 0], [2, 0]], [W2, [2, 0], [3, 0]], [W2, [3, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [SWITCH, [4, 2], [4, 4]], [BATTERY, [4, 6], [4, 4]],
    [W4, [0, 6], [3, 6]], [W2, [3, 6], [4, 6]], [W2, [0, 0], [0, 1]], [RHEOSTAT, [0, 1], { pos: 0.5 }], [W4, [0, 3], [0, 6]],
    [PNP, [2, 0]], [NPN, [1, 1]], [W2, [3, 2], [3, 3]], [W2, [2, 3], [3, 3]], [W2, [3, 3], [3, 4]], [LAMP_6V, [3, 4], [3, 6]],
  ],
  201: [
    [R100K, [0, 0], [2, 0]], [W2, [2, 0], [3, 0]], [R10K, [3, 0], [5, 0]], [W3, [5, 0], [7, 0]], [SWITCH, [7, 0], [9, 0]],
    [BATTERY, [9, 2], [9, 0]], [W2, [9, 2], [9, 3]], [BATTERY, [9, 5], [9, 3]],
    [W5, [0, 5], [4, 5]], [W2, [4, 5], [5, 5]], [W4, [5, 5], [8, 5]], [W2, [8, 5], [9, 5]],
    [W4, [0, 0], [0, 3]], [COIL, [0, 2], [2, 2]], [VARCAP, [0, 3], [2, 3]], [C20N, [0, 3], [0, 5]], [HF_AMP, [2, 2]], [W2, [2, 4], [2, 5]],
    [W3, [3, 0], [3, 2]], [W2, [3, 2], [3, 3]], [C10U, [3, 2], [5, 2]], [C100N, [3, 3], [3, 5]],
    [RHEOSTAT, [5, 0], { flip: true, pos: 1 }], [NPN, [5, 1]], [PNP, [6, 0]], [W2, [7, 2], [7, 3]], [SPEAKER, [7, 3], [7, 5]], [W3, [6, 3], [6, 5]],
  ],
  204: ledResistor(SWITCH, [[RED_LED, [0, 0], [0, 2]]]),
  205: ledResistor(SWITCH, [[GREEN_LED, [0, 0], [0, 2]], [RED_LED, [1, 0], [1, 2]]]),
  206: [
    [GREEN_LED, [2, 0], [0, 0]], [R100, [2, 0], [4, 0]], [RED_LED, [2, 1], [0, 1]], [R1K, [2, 1], [4, 1]],
    [W2, [0, 0], [0, 1]], [W2, [0, 1], [0, 2]], [W2, [4, 0], [4, 1]], [W2, [4, 1], [4, 2]], [BATTERY, [0, 2], [2, 2]], [SWITCH, [2, 2], [4, 2]],
  ],
  207: [[GREEN_LED, [2, 0], [0, 0]], [RED_LED, [4, 0], [2, 0]], [R100, [4, 0], [4, 2]], [BATTERY, [0, 0], [0, 2]], [SWITCH, [0, 2], [2, 2]], [BATTERY, [2, 2], [4, 2]]],
  208: ledResistor(BUTTON, [[RED_LED, [0, 0], [0, 2]]]),
  209: [[W3, [0, 0], [2, 0]], [R100, [2, 0], [4, 0]], [RED_LED, [0, 0], [0, 2]], [GREEN_LED, [2, 2], [2, 0]], [W3, [0, 2], [2, 2]], [W3, [2, 2], [4, 2]], [BATTERY, [4, 2], [4, 0]]],
  210: [[LAMP_6V, [0, 0], [2, 0]], [LAMP_2V5, [2, 0], [4, 0]], [BATTERY, [0, 0], [0, 2]], [SWITCH, [4, 2], [4, 0]], [W3, [0, 2], [2, 2]], [BATTERY, [2, 2], [4, 2]]],
  211: [[LAMP_2V5, [0, 0], [0, 2]], [LAMP_6V, [2, 0], [2, 2]], [BATTERY, [4, 2], [4, 0]], [W3, [0, 0], [2, 0]], [W3, [2, 0], [4, 0]], [W3, [0, 2], [2, 2]], [SWITCH, [2, 2], [4, 2]]],
  216: [
    [SWITCH, [0, 0], [2, 0]], [BUTTON, [2, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W2, [4, 2], [4, 3]], [BATTERY, [4, 5], [4, 3]], [W6, [0, 0], [0, 5]],
    [R1K, [2, 0], [2, 2]], [W2, [2, 2], [2, 3]], [C470U, [2, 3], [2, 5]], [GREEN_LED, [0, 5], [2, 5]], [RED_LED, [2, 5], [4, 5]],
  ],
  233: [
    [W3, [0, 0], [2, 0]], [W3, [2, 0], [4, 0]], [SWITCH, [4, 0], [6, 0]], [BATTERY, [6, 2], [6, 0]], [W2, [6, 2], [6, 3]], [W2, [6, 3], [6, 4]],
    [R100K, [0, 0], [0, 2]], [W3, [0, 2], [0, 4]], [W2, [0, 2], [1, 2]], [NPN, [1, 1]], [W2, [2, 1], [3, 1]], [PNP, [3, 0]],
    [W2, [2, 3], [3, 3]], [W4, [3, 3], [6, 3]], [PIEZO, [0, 4], [2, 4]], [R1K, [2, 4], [4, 4]], [SPEAKER, [4, 4], [6, 4]], [W3, [4, 2], [4, 4], { over: [[4, 3]] }],
  ],
  // Figures from book 1 of the 999-circuit kit (practical lessons), keyed by figure number.
  '8.2': [[METER, [2, 0], [0, 0]], [W3, [0, 0], [0, 2]], [W3, [2, 0], [2, 2]], [COIL, [0, 2], [2, 2]]],
  '8.3': [
    [COIL, [0, 0], [2, 0]], [LAMP_6V, [2, 0], [4, 0]], [W2, [4, 0], [5, 0]], [BATTERY, [5, 2], [5, 0]], [W3, [0, 0], [0, 2]],
    [SWITCH, [0, 2], [2, 2]], [BATTERY, [2, 2], [4, 2]], [W2, [4, 2], [5, 2]], [W2, [2, 0], [2, 1]], [W2, [4, 0], [4, 1]], [BUTTON, [2, 1], [4, 1]],
  ],
  '9.5': [
    [W2, [0, 0], [1, 0]], [METER, [3, 0], [1, 0]], [W2, [3, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]],
    [BUTTON, [0, 0], [0, 2]], [R5K1, [1, 0], [1, 2]], [W2, [0, 2], [1, 2]], [R10K, [1, 2], [3, 2]], [W2, [3, 2], [4, 2]],
  ],
  '9.6': [
    [R1K, [1, 1], [3, 1]], [W3, [3, 0], [3, 2]], [METER, [5, 0], [3, 0]], [R100, [3, 2], [5, 2]], [W3, [5, 0], [5, 2]],
    [W2, [5, 1], [6, 1]], [BATTERY, [6, 3], [6, 1]], [RED_LED, [1, 1], [1, 3]], [W3, [1, 3], [3, 3]], [SWITCH, [3, 3], [5, 3]], [W2, [5, 3], [6, 3]],
  ],
  '9.7': [
    [BATTERY, [0, 0], [0, 2]], [R100, [0, 0], [2, 0]], [GREEN_LED, [4, 0], [2, 0]], [R10K, [2, -2], [2, 0]], [METER, [4, -2], [2, -2]],
    [SWITCH, [4, -2], [4, 0]], [W4, [4, 0], [4, 3]], [W4, [1, 3], [4, 3]], [RHEOSTAT, [0, 2], { flip: true, rot: 3, pos: 1 }],
  ],
  '13.3': [[DIODE, [2, 0], [0, 0]], [LAMP_2V5, [0, 0], [0, 2]], [BATTERY, [2, 2], [2, 0]], [SWITCH, [0, 2], [2, 2]]],
  '13.4': [[DIODE, [2, 0], [0, 0]], [MOTOR, [0, 0], [0, 2]], [BATTERY, [2, 2], [2, 0]], [SWITCH, [0, 2], [2, 2]]],
  '15.2': [
    [W3, [0, 0], [2, 0]], [SWITCH, [2, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W2, [4, 2], [4, 3]], [BATTERY, [4, 5], [4, 3]], [W3, [2, 5], [4, 5]],
    [W2, [2, 0], [2, 1]], [LAMP_6V, [2, 1], [2, 3]], [SCR, [1, 3]], [TOUCH, [0, 0], [0, 2]], [R5K1, [0, 2], [0, 4]], [W2, [0, 4], [1, 4]],
  ],
  '19.2': [
    [SEG7, [1, 1]], [W2, [2, 0], [2, 1]], [W4, [2, 0], [5, 0]], [SWITCH, [5, 0], [5, 2]], [BATTERY, [5, 4], [5, 2]], [W2, [5, 4], [5, 5]],
    [W5, [0, 1], [0, 5]], [W2, [0, 2], [1, 2]], [W2, [0, 3], [1, 3]], [W2, [0, 4], [1, 4]], [W2, [0, 5], [1, 5]], [W5, [1, 5], [5, 5]],
  ],
  '19.3': [
    [SEG7, [3, 1]], [W3, [0, 0], [2, 0]], [W2, [2, 0], [3, 0]], [W5, [3, 0], [7, 0]], [W2, [4, 0], [4, 1]],
    [W2, [7, 0], [7, 1]], [BATTERY, [7, 3], [7, 1]], [SWITCH, [7, 3], [7, 5]], [W7, [1, 5], [7, 5]],
    [PHOTO, [0, 0], [0, 2]], [NPN, [0, 1]], [W2, [1, 1], [2, 1]], [W4, [2, 1], [2, 4]], [W2, [2, 1], [3, 1]],
    [W2, [2, 2], [3, 2]], [W2, [2, 3], [3, 3]], [W2, [2, 4], [3, 4]], [W3, [1, 3], [1, 5]],
    [W2, [5, 1], [6, 1]], [W2, [5, 3], [6, 3]], [W4, [6, 1], [6, 4]], [W2, [6, 4], [6, 5]],
  ],
  '20.1': [
    [SWITCH, [0, 0], [2, 0]], [R1K, [2, 0], [4, 0]], [W2, [4, 0], [5, 0]], [W5, [5, 0], [5, 4]], [W5, [0, 0], [0, 4]],
    [W2, [2, 0], [2, 1]], [NPN, [3, 1], { rot: 1 }], [W2, [0, 2], [1, 2]], [LAMP_2V5, [3, 2], [3, 4]],
    [BATTERY, [0, 4], [2, 4]], [W2, [2, 4], [3, 4]], [W3, [3, 4], [5, 4]],
  ],
  '20.2': [
    [W2, [0, 0], [1, 0]], [GREEN_LED, [3, 0], [1, 0]], [W2, [3, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W2, [4, 2], [4, 3]],
    [R100, [0, 0], [0, 2]], [W2, [0, 2], [0, 3]], [W2, [0, 3], [1, 3]], [SWITCH, [1, 2], [3, 2]], [BUTTON, [1, 3], [3, 3]],
    [W2, [1, 2], [1, 3]], [W2, [3, 2], [3, 3]], [W2, [3, 3], [4, 3]],
  ],
  '20.3': [[GREEN_LED, [2, 0], [0, 0]], [R100, [2, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W3, [0, 0], [0, 2]], [SWITCH, [0, 2], [2, 2]], [BUTTON, [2, 2], [4, 2]]],
  '20.4': [
    [SWITCH, [0, 0], [2, 0]], [R100, [2, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W2, [4, 2], [4, 3]],
    [W2, [2, 0], [2, 1]], [GREEN_LED, [2, 1], [2, 3]], [W4, [0, 0], [0, 3]], [BUTTON, [0, 3], [2, 3]], [W3, [2, 3], [4, 3]],
  ],
  '20.5': [
    [R100, [2, 0], [4, 0]], [BATTERY, [4, 2], [4, 0]], [W2, [4, 2], [4, 3]], [W2, [2, 0], [2, 1]], [GREEN_LED, [2, 1], [2, 3]],
    [W2, [1, 0], [2, 0]], [SWITCH, [1, 0], [1, 2]], [W2, [1, 2], [1, 3]], [W2, [0, 0], [1, 0]], [BUTTON, [0, 0], [0, 2]],
    [W2, [0, 2], [0, 3]], [W5, [0, 3], [4, 3]],
  ],
  319: [
    [FM, [0, 0]], [W2, [1, 0], [2, 0]], [W6, [2, 0], [7, 0]], [W2, [5, 0], [5, 1]], [AMP, [4, 1]],
    [W2, [1, 1], [2, 1]], [W3, [2, 1], [2, 3]], [C100N, [2, 2], [4, 2]], [R5K1, [2, 3], [2, 5]],
    [W4, [1, 2], [1, 5]], [W4, [1, 5], [4, 5]], [W2, [4, 5], [5, 5]], [W3, [4, 3], [4, 5]], [SPEAKER, [5, 3], [5, 5]],
    [BATTERY, [5, 5], [7, 5]], [SWITCH, [7, 3], [7, 5]], [BATTERY, [7, 3], [7, 1]], [W2, [7, 0], [7, 1]],
  ],
}

function build(n: string, rows: Row[]): Placed[] {
  const parts: Placed[] = rows.map(([code, a, third, opts], i) => {
    const id = `${n}-${i}`
    return isMultiPin(code) ? { id, code, a, ...(third as Opts | undefined) } : { id, code, a, b: third as Pt, ...opts }
  })
  // Center on the board.
  const pts = parts.flatMap(pointsOf)
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const dx = Math.floor((COLS - 1 - Math.max(...xs) - Math.min(...xs)) / 2)
  const dy = Math.floor((ROWS - 1 - Math.max(...ys) - Math.min(...ys)) / 2)
  const move = ([x, y]: Pt): Pt => [x + dx, y + dy]
  return parts.map((p) => ({ ...p, a: move(p.a), ...(p.b && { b: move(p.b) }), ...(p.over && { over: p.over.map(move) }) }))
}

/** A circuit number of the 320-circuit manual, or a book-1 figure like '9.5'. */
export type PresetId = number | string
export const isFigure = (id: PresetId) => String(id).includes('.')

export const PRESETS: Record<string, Placed[]> = Object.fromEntries(
  Object.entries(ROWS_BY_SCHEME).map(([n, rows]) => [n, build(n, rows)]),
)
