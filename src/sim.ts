import { PART } from './data/parts'

export type Pt = [number, number]
/** a→b orientation: battery a=−, b=+; LED a=anode(+); motor a=+. */
export type Placed = { id: string; code: number; a: Pt; b: Pt; on?: boolean }
export type Env = { magnet: boolean; light: boolean }
export type PartState = { current: number; level: number } // level 0..1 = brightness / speed
export type SimResult = { parts: Record<string, PartState>; short: boolean }

const BATTERY_V = 3, BATTERY_R = 0.5
const LED_VF = 1.8, LED_R = 30
const GMIN = 1e-9

export const key = ([x, y]: Pt) => `${x},${y}`

/** All grid points from a to b (parts are straight, horizontal or vertical). */
export function pointsOf({ a, b }: Pick<Placed, 'a' | 'b'>): Pt[] {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))
  const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1])
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + dx * i, a[1] + dy * i] as Pt)
}

function closes(p: Placed, env: Env) {
  const kind = PART[p.code].kind
  return (kind === 'switch' || kind === 'button') ? !!p.on : kind === 'reed' ? env.magnet : false
}

/** Two-terminal element with current a→b = g·(Va − Vb + e). */
type Elem = { id: string; code: number; a: number; b: number; g: number; e: number; led?: boolean }

export function simulate(parts: Placed[], env: Env): SimResult {
  // 1. Merge nodes joined by zero-ohm parts (wires and closed contacts).
  const parent = new Map<string, string>()
  const find = (k: string): string => {
    if (!parent.has(k)) parent.set(k, k)
    const p = parent.get(k)!
    if (p === k) return k
    const r = find(p)
    parent.set(k, r)
    return r
  }
  const union = (x: string, y: string) => parent.set(find(x), find(y))
  for (const p of parts) {
    const pts = pointsOf(p).map(key)
    pts.forEach((k) => find(k))
    if (PART[p.code].kind === 'wire') pts.forEach((k, i) => i && union(pts[i - 1], k))
    else if (closes(p, env)) union(pts[0], pts.at(-1)!)
  }

  // 2. Build elements on merged nodes.
  const index = new Map<string, number>()
  const node = (pt: Pt) => {
    const r = find(key(pt))
    if (!index.has(r)) index.set(r, index.size)
    return index.get(r)!
  }
  const elems: Elem[] = []
  let short = false
  for (const p of parts) {
    const part = PART[p.code]
    const a = node(p.a), b = node(p.b)
    const add = (g: number, e = 0, led = false) => elems.push({ id: p.id, code: p.code, a, b, g, e, led })
    switch (part.kind) {
      case 'battery':
        if (a === b) short = true
        add(1 / BATTERY_R, BATTERY_V)
        break
      case 'led': add(1 / LED_R, -LED_VF, true); break
      case 'photo': add(1 / (env.light ? 1_000 : 100_000)); break
      case 'lamp': case 'motor': case 'resistor': add(1 / part.ohms!); break
    }
  }

  // 3. Nodal analysis; LEDs are ideal diodes + Vf + R, iterated until their on/off states settle.
  const n = index.size
  const ledOn = new Map(elems.filter((e) => e.led).map((e) => [e, true]))
  let v: number[] = new Array(n).fill(0)
  for (let iter = 0; iter < 20; iter++) {
    v = solve(n, elems.filter((e) => !e.led || ledOn.get(e)))
    let changed = false
    for (const [e, on] of ledOn) {
      const next = on ? cur(e, v) > 0 : v[e.a] - v[e.b] > LED_VF
      if (next !== on) { ledOn.set(e, next); changed = true }
    }
    if (!changed) break
  }

  const out: Record<string, PartState> = {}
  for (const e of elems) {
    const i = e.led && !ledOn.get(e) ? 0 : cur(e, v)
    if (PART[e.code].kind === 'battery' && Math.abs(i) > 2) short = true
    out[e.id] = { current: i, level: levelOf(e.code, i) }
  }
  return { parts: out, short }
}

const cur = (e: Elem, v: number[]) => (e.a === e.b ? 0 : e.g * (v[e.a] - v[e.b] + e.e))

function levelOf(code: number, i: number) {
  const part = PART[code]
  const clamp = (x: number) => Math.max(0, Math.min(1, x))
  switch (part.kind) {
    case 'lamp': { const rated = code === 27 ? 6 : 2.5; return clamp(((i * part.ohms!) / rated) ** 2) }
    case 'led': return clamp(i / 0.02)
    case 'motor': return Math.max(-1, Math.min(1, i / 0.4)) // signed: direction of rotation
    default: return 0
  }
}

function solve(n: number, elems: Elem[]): number[] {
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0))
  for (let k = 0; k < n; k++) A[k][k] += GMIN
  for (const { a, b, g, e } of elems) {
    if (a === b) continue
    A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g
    A[a][n] -= g * e; A[b][n] += g * e
  }
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    ;[A[c], A[piv]] = [A[piv], A[c]]
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c]
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = A[r][n]
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]
    x[r] = s / A[r][r]
  }
  return x
}
