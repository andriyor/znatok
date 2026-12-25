import type { Placed, Pt } from '../sim'

// Circuits 1–8 traced from manual pages 1–3, placed on the board with an offset of (2, 2).
// Orientation a→b: battery −→+, LED anode→cathode, motor +→−.
type Row = [code: number, a: Pt, b: Pt]

const loop = (top: Row[], left: Row, right: Row, bottom: Row[]): Row[] => [left, right, ...bottom, ...top]

const lampOrMotor = (code: number, contact: number): Row[] =>
  loop(
    [[2, [0, 0], [1, 0]], code === 24 ? [24, [3, 0], [1, 0]] : [code, [1, 0], [3, 0]], [2, [3, 0], [4, 0]]],
    [3, [0, 0], [0, 2]],
    [19, [4, 2], [4, 0]],
    [[2, [0, 2], [1, 2]], [contact, [1, 2], [3, 2]], [2, [3, 2], [4, 2]]],
  )

const ledLoop = (reversed: boolean): Row[] =>
  loop(
    [[2, [0, 0], [1, 0]], [18, [1, 0], [3, 0]], [2, [3, 0], [4, 0]]],
    reversed ? [17, [0, 2], [0, 0]] : [17, [0, 0], [0, 2]],
    [19, [4, 2], [4, 0]],
    [[2, [0, 2], [1, 2]], [15, [1, 2], [3, 2]], [2, [3, 2], [4, 2]]],
  )

const ROWS: Record<number, Row[]> = {
  1: lampOrMotor(18, 15),
  2: lampOrMotor(18, 13),
  3: lampOrMotor(24, 15),
  4: lampOrMotor(24, 13),
  5: [
    [19, [0, 0], [0, 2]],
    [3, [0, 2], [2, 2]],
    [19, [2, 2], [4, 2]],
    [15, [4, 2], [4, 0]],
    [18, [0, 0], [2, 0]],
    [24, [4, 0], [2, 0]],
  ],
  6: [
    [18, [0, 0], [0, 2]],
    [24, [2, 0], [2, 2]],
    [19, [4, 2], [4, 0]],
    [3, [0, 2], [2, 2]],
    [15, [2, 2], [4, 2]],
    [3, [0, 0], [2, 0]],
    [3, [2, 0], [4, 0]],
  ],
  7: ledLoop(false),
  8: ledLoop(true),
}

const OFFSET: Pt = [2, 2]
const shift = ([x, y]: Pt): Pt => [x + OFFSET[0], y + OFFSET[1]]

export const PRESETS: Record<number, Placed[]> = Object.fromEntries(
  Object.entries(ROWS).map(([n, rows]) => [
    n,
    rows.map(([code, a, b], i) => ({ id: `${n}-${i}`, code, a: shift(a), b: shift(b) })),
  ]),
)
