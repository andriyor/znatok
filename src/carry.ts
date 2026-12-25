import { PART, spanOf } from './data/parts'
import { COLS, ROWS } from './data/presets'
import type { Placed, Pt } from './sim'

/** A part being carried onto the board: new from the palette, or an existing one (base) being moved. */
export type Carry = {
  code: number
  base?: Placed
  /** Stud where an existing part was grabbed; the ghost moves by hover − grab. */
  grab?: Pt
  /** Extra quarter turns and flip added while carrying (R, F). */
  rot: number
  flip: boolean
  /** True while the pointer is held (drag); false after a plain click on the palette (click a stud to drop). */
  drag: boolean
  x: number
  y: number
}

const DIRS: Pt[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const turn = ([x, y]: Pt, [px, py]: Pt, r: number): Pt => {
  for (let i = 0; i < r; i++) [x, y] = [px - (y - py), py + (x - px)]
  return [x, y]
}
export const inBoard = ([x, y]: Pt) => x >= 0 && y >= 0 && x < COLS && y < ROWS

/** Where the carried part would land with the pointer over stud `at`. */
export function ghostOf(c: Carry, at: Pt): Placed {
  const id = c.base?.id ?? 'ghost'
  if (!c.base) {
    if (PART[c.code].pins) return { id, code: c.code, a: at, rot: c.rot, flip: c.flip, pos: 0.5 }
    const [dx, dy] = DIRS[c.rot % 4], n = spanOf(c.code)
    return { id, code: c.code, a: at, b: [at[0] + dx * n, at[1] + dy * n], ...(PART[c.code].kind === 'varcap' && { pos: 0.5 }) }
  }
  const g = c.grab!, d: Pt = [at[0] - g[0], at[1] - g[1]]
  const move = (p: Pt): Pt => { const [x, y] = turn(p, g, c.rot); return [x + d[0], y + d[1]] }
  const p = c.base
  if (PART[p.code].pins) return { ...p, a: move(p.a), rot: ((p.rot ?? 0) + c.rot) % 4, flip: c.flip ? !p.flip : p.flip }
  return { ...p, a: move(p.a), b: move(p.b!), ...(p.over && { over: p.over.map(move) }) }
}
