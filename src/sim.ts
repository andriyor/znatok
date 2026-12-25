import { PART, type Kind } from './data/parts'
import * as S from './sounds'

export type Pt = [number, number]
/**
 * Two-pin parts go from a to b (battery a=−, b=+; LED/diode a=anode; motor and galvanometer a=+).
 * Multi-pin parts sit with their footprint's (0,0) at a, flipped (mirror x) and then rotated rot×90°.
 */
export type Placed = {
  id: string; code: number; a: Pt; b?: Pt
  rot?: number; flip?: boolean
  on?: boolean // switch / button state
  pos?: number // rheostat wiper or variable capacitor setting, 0..1
  over?: Pt[] // studs a raised wire passes over without touching (manual's level marks leave a gap)
}
export type Env = { magnet: boolean; light: boolean; touch: boolean; spin: boolean }
export type PartState = { current: number; level: number; segs?: number[] }
export type Levels = { parts: Record<string, PartState>; short: boolean }

export const SAMPLE_RATE = 20_000
const DT = 1 / SAMPLE_RATE
const GMIN = 1e-9
// Lowish gain: with stronger transistors the manual's oscillators and radios saturate instead of working.
const BETA = 80

export const key = ([x, y]: Pt) => `${x},${y}`

export function transform([x, y]: Pt, p: Pick<Placed, 'a' | 'rot' | 'flip'>): Pt {
  if (p.flip) x = -x
  for (let r = 0; r < (p.rot ?? 0) % 4; r++) [x, y] = [-y, x]
  return [p.a[0] + x, p.a[1] + y]
}

/** Studs a part connects to, in footprint order (two-pin parts: [a, b]). */
export function pinsOf(p: Placed): Pt[] {
  const pins = PART[p.code].pins
  return pins ? pins.map((q) => transform(q.at, p)) : [p.a, p.b!]
}

/** Every stud a part touches (wires touch all studs along their length). */
export function pointsOf(p: Placed): Pt[] {
  if (PART[p.code].pins) return pinsOf(p)
  const { a, b } = p as Required<Placed>
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))
  const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1])
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + dx * i, a[1] + dy * i] as Pt)
}

/** Studs that are electrical contacts: every stud of a wire, the pins of anything else. */
const contactsOf = (p: Placed) =>
  PART[p.code].kind === 'wire' ? pointsOf(p).filter((q) => !p.over?.some((o) => key(o) === key(q))) : pinsOf(p)

/** Dense modified-nodal matrix. Element current "a→b" means it leaves node a through the element. */
class Mna {
  readonly n: number
  readonly A: Float64Array
  readonly x: Float64Array
  constructor(n: number) {
    this.n = n
    this.A = new Float64Array(n * (n + 1))
    this.x = new Float64Array(n)
  }
  clear() {
    this.A.fill(0)
    for (let k = 0; k < this.n; k++) this.A[k * (this.n + 1) + k] = GMIN
  }
  private add(r: number, c: number, v: number) { this.A[r * (this.n + 1) + c] += v }
  src(a: number, b: number, i: number) { this.A[a * (this.n + 1) + this.n] -= i; this.A[b * (this.n + 1) + this.n] += i }
  g(a: number, b: number, g: number) {
    if (a === b) return
    this.add(a, a, g); this.add(b, b, g); this.add(a, b, -g); this.add(b, a, -g)
  }
  /** i(a→b) = g·(Va − Vb + e) */
  norton(a: number, b: number, g: number, e: number) {
    if (a === b) return
    this.g(a, b, g); this.src(a, b, g * e)
  }
  /** i(a→b) = Σ coef·V(node) + c */
  lin(a: number, b: number, terms: [number, number][], c = 0) {
    for (const [k, coef] of terms) { this.add(a, k, coef); this.add(b, k, -coef) }
    this.src(a, b, c)
  }
  solve(): Float64Array {
    const { n, A, x } = this, w = n + 1
    for (let c = 0; c < n; c++) {
      let piv = c
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r * w + c]) > Math.abs(A[piv * w + c])) piv = r
      if (piv !== c) for (let k = c; k <= n; k++) { const t = A[c * w + k]; A[c * w + k] = A[piv * w + k]; A[piv * w + k] = t }
      const d = A[c * w + c]
      for (let r = c + 1; r < n; r++) {
        const f = A[r * w + c] / d
        if (f) for (let k = c; k <= n; k++) A[r * w + k] -= f * A[c * w + k]
      }
    }
    for (let r = n - 1; r >= 0; r--) {
      let s = A[r * w + n]
      for (let k = r + 1; k < n; k++) s -= A[r * w + k] * x[k]
      x[r] = s / A[r * w + r]
    }
    return x
  }
}

type El = {
  id: string
  kind: Kind
  stamp(m: Mna): void
  /** Piecewise-linear parts: pick the state that matches the solution; true if it changed. */
  update?(v: Float64Array): boolean
  /** Called once per accepted time step. */
  commit?(v: Float64Array): void
  /** Main current through the part (for brightness, speed, sound). */
  i?(v: Float64Array): number
  /** Contribution to the speaker output. */
  sound?(v: Float64Array): number
  /** Per-segment currents (7-segment display). */
  segs?(v: Float64Array): number[]
}

type Acc = { abs: number; sum: number; sq: number; n: number; segs?: number[] }

export class Engine {
  t = 0
  env: Env = { magnet: false, light: true, touch: false, spin: false }
  clapAt = -Infinity
  /** Time and direction of the last magnet move (induces a pulse in the coil). */
  private magnetAt = -Infinity
  private magnetDir = 0
  /** Live microphone sample source, -1..1. */
  micInput: (() => number) | null = null

  private els: El[] = []
  private m = new Mna(0)
  private v = new Float64Array(0)
  private state = new Map<string, Record<string, unknown>>()
  private acc = new Map<string, Acc>()
  private actions = new Map<string, (name: string) => void>()
  private audio: number[] = []
  private parts: Placed[] = []

  load(parts: Placed[], env: Env) {
    if (env.magnet !== this.env.magnet) { this.magnetAt = this.t; this.magnetDir = env.magnet ? 1 : -1 }
    this.parts = parts
    this.env = env
    const ids = new Set(parts.map((p) => p.id))
    for (const id of this.state.keys()) if (!ids.has(id)) this.state.delete(id)
    this.acc.clear()
    this.actions.clear()

    // Merge contacts joined by zero-ohm parts.
    const parent = new Map<string, string>()
    const find = (k: string): string => {
      if (!parent.has(k)) parent.set(k, k)
      const q = parent.get(k)!
      if (q === k) return k
      const r = find(q)
      parent.set(k, r)
      return r
    }
    parts.forEach((p) => {
      const kind = PART[p.code].kind
      const ks = contactsOf(p).map(key)
      ks.forEach((k) => find(k))
      const union = (x: string, y: string) => parent.set(find(x), find(y))
      if (kind === 'wire') ks.forEach((k, j) => j && union(ks[j - 1], k))
      else if ((kind === 'switch' || kind === 'button') && p.on) union(ks[0], ks[1])
      else if (kind === 'reed' && env.magnet) union(ks[0], ks[1])
      else if (kind === 'hfamp') union(ks[0], ks[1]) // IN and M are joined inside the module
    })
    const index = new Map<string, number>()
    const node = (pt: Pt) => {
      const r = find(key(pt))
      if (!index.has(r)) index.set(r, index.size)
      return index.get(r)!
    }
    const degree = new Map<number, number>()
    parts.forEach((p) => contactsOf(p).forEach((pt) => {
      const k = node(pt)
      degree.set(k, (degree.get(k) ?? 0) + 1)
    }))
    const tuning = parts.find((p) => PART[p.code].kind === 'varcap')?.pos ?? 0.5
    const hasVarcap = parts.some((p) => PART[p.code].kind === 'varcap')

    this.els = []
    parts.forEach((p) => {
      const el = this.element(p, pinsOf(p).map(node), degree, hasVarcap ? tuning : null)
      if (el) this.els.push(el)
    })
    const n = Math.max(index.size, 1)
    if (n !== this.m.n) {
      this.m = new Mna(n)
      this.v = new Float64Array(n)
    }
  }

  clapNow() { this.clapAt = this.t }
  setMic(source: (() => number) | null) { this.micInput = source }

  /** Press a button built into a part (the FM chip's T and R). */
  action(id: string, name: string) { this.actions.get(id)?.(name) }

  step(count: number) {
    const sound = this.els.filter((e) => e.sound)
    const measured = this.els.filter((e) => e.i)
    const nonlinear = this.els.filter((e) => e.update)
    const committing = this.els.filter((e) => e.commit)
    for (let s = 0; s < count; s++) {
      let v: Float64Array = this.v
      for (let iter = 0; iter < 25; iter++) {
        this.m.clear()
        for (const e of this.els) e.stamp(this.m)
        v = this.m.solve()
        let changed = false
        for (const e of nonlinear) if (e.update!(v)) changed = true
        if (!changed) break
      }
      for (const e of measured) {
        const i = e.i!(v)
        let a = this.acc.get(e.id)
        if (!a) this.acc.set(e.id, (a = { abs: 0, sum: 0, sq: 0, n: 0 }))
        a.abs += Math.abs(i); a.sum += i; a.sq += i * i; a.n++
        if (e.segs) { const g = e.segs(v); a.segs ??= g.map(() => 0); g.forEach((x, k) => (a.segs![k] += x)) }
      }
      let out = 0
      for (const e of sound) out += e.sound!(v)
      this.audio.push(out)
      for (const e of committing) e.commit!(v)
      this.v.set(v)
      this.t += DT
    }
  }

  /** Speaker samples produced since the last call. */
  pullAudio(): number[] {
    const a = this.audio
    this.audio = []
    return a
  }

  /** Averages since the last call: brightness, motor speed (signed), speaker loudness. */
  levels(): Levels {
    const parts: Record<string, PartState> = {}
    let short = false
    for (const p of this.parts) {
      const a = this.acc.get(p.id)
      if (!a || !a.n) continue
      const part = PART[p.code]
      const abs = a.abs / a.n, avg = a.sum / a.n, rms = Math.sqrt(a.sq / a.n)
      const clamp = (x: number) => Math.max(0, Math.min(1, x))
      let level = 0
      switch (part.kind) {
        case 'lamp': level = clamp(((rms * part.ohms!) / (p.code === 27 ? 6 : 2.5)) ** 2); break
        case 'led': level = clamp(abs / 0.02); break
        case 'motor': level = Math.abs(avg) < 0.05 ? 0 : Math.max(-1, Math.min(1, avg / 0.4)); break
        case 'speaker': level = clamp(Math.sqrt(Math.max(0, a.sq / a.n - avg * avg)) / 0.08); break
        case 'battery': if (abs > 2) short = true; break
        case 'meter': level = Math.max(-1, Math.min(1, avg / 300e-6)); break
        case 'diode': case 'scr': level = clamp(abs / 0.02); break
      }
      parts[p.id] = { current: abs, level, ...(a.segs && { segs: a.segs.map((x) => clamp(x / a.n / 0.004)) }) }
    }
    this.acc.clear()
    return { parts, short }
  }

  private persist<T extends Record<string, unknown>>(id: string, init: T): T {
    if (!this.state.has(id)) this.state.set(id, init)
    return this.state.get(id) as T
  }

  private clap() {
    const dt = this.t - this.clapAt
    return dt >= 0 && dt < 0.15 ? Math.exp(-dt / 0.04) : 0
  }

  private element(p: Placed, n: number[], degree: Map<number, number>, tuning: number | null): El | null {
    const part = PART[p.code]
    const { id } = p
    const [a, b] = n
    const base = { id, kind: part.kind }
    const two = (g: () => number, e: () => number = () => 0, extra: Partial<El> = {}): El => ({
      ...base,
      stamp: (m) => m.norton(a, b, g(), e()),
      i: (v) => g() * (v[a] - v[b] + e()),
      ...extra,
    })
    const env = this.env

    switch (part.kind) {
      case 'battery': return two(() => 2, () => 3)
      case 'lamp': case 'resistor': return two(() => 1 / part.ohms!)
      case 'motor': return two(() => 1 / part.ohms!, () => (env.spin ? -1.2 : 0)) // spun by hand/air it generates
      case 'photo': return two(() => 1 / (env.light ? 1_000 : 1_000_000))
      case 'touch': return env.touch ? two(() => 1 / 200_000) : null
      case 'speaker': return two(() => 1 / part.ohms!, undefined, { sound: (v) => 2.5 * (v[a] - v[b]) / part.ohms! })
      case 'mic': return two(() => 1 / part.ohms!, () => -0.05 * (this.clap() * S.noise() + (this.micInput?.() ?? 0)))
      case 'antenna': {
        // Picks up the station the variable capacitor is tuned to.
        return two(() => 1 / part.ohms!, () => {
          const dt = this.t - this.magnetAt
          const induced = dt >= 0 && dt < 0.4 ? this.magnetDir * 0.25 * Math.exp(-dt / 0.06) : 0 // magnet moved past the coil
          if (tuning === null) return induced
          const k = S.STATIONS.reduce((best, s, i) => (Math.abs(s - tuning) < Math.abs(S.STATIONS[best] - tuning) ? i : best), 0)
          const gain = Math.exp(-(((tuning - S.STATIONS[k]) / 0.06) ** 2))
          return 0.01 * (gain * S.station(k, this.t) + (1 - gain) * 0.08 * S.noise())
        })
      }
      case 'meter': return two(() => 1 / part.ohms!)
      case 'led': case 'diode': {
        const st = this.persist(id, { on: false })
        const [G, VF] = part.kind === 'led' ? [1 / 30, 1.8] : [1 / 2, 0.6]
        return {
          ...base,
          stamp: (m) => { if (st.on) m.norton(a, b, G, -VF) },
          update: (v) => {
            const next = st.on ? G * (v[a] - v[b] - VF) > 0 : v[a] - v[b] > VF
            if (next === st.on) return false
            st.on = next
            return true
          },
          i: (v) => (st.on ? G * (v[a] - v[b] - VF) : 0),
        }
      }
      case 'cap': case 'varcap': case 'piezo': {
        const st = this.persist(id, { v: 0 })
        const G = part.farads! / DT
        const isPiezo = part.kind === 'piezo'
        return {
          ...base,
          stamp: (m) => {
            m.norton(a, b, G, -st.v)
            if (isPiezo) {
              const c = this.clap()
              if (c > 0.05) m.norton(a, b, 1 / 500, 3 * c * S.noise()) // a clap makes the piezo conduct and ring
            }
          },
          commit: (v) => { st.v = v[a] - v[b] },
          i: (v) => G * (v[a] - v[b] - st.v),
          sound: isPiezo ? (v) => 0.04 * (v[a] - v[b]) : undefined,
        }
      }
      case 'rheostat': {
        const [A, B, W] = n
        const pos = p.pos ?? 0.5
        const R = part.ohms!
        return {
          ...base,
          stamp: (m) => { m.g(A, W, 1 / Math.max(50, pos * R)); m.g(W, B, 1 / Math.max(50, (1 - pos) * R)) },
        }
      }
      case 'npn': return this.bjt(base, n[0], n[1], n[2], true, BETA)
      case 'pnp': return this.bjt(base, n[0], n[2], n[1], false, BETA)
      case 'hfamp': return this.bjt(base, n[0], n[3], n[2], true, 20)
      case 'music': case 'alarm': case 'space': return this.soundChip(p, n, degree)
      case 'amp': return this.amp(base, n)
      case 'fm': return this.fm(p, n)
      case 'seg7': return this.seg7(base, n)
      case 'scr': return this.scr(base, n[0], n[1], n[2])
      default: return null // wires, washers, switches and reeds only merge studs
    }
  }

  /** Piecewise-linear transistor: off, active (Ic = β·Ib) or saturated (Vce = 0.2 V). */
  private bjt(base: Pick<El, 'id' | 'kind'>, B: number, C: number, E: number, npn: boolean, beta: number): El {
    const st = this.persist(base.id, { s: 'off' as 'off' | 'act' | 'sat' })
    const GBE = 1 / 100, VBE = 0.7, GCE = 1 / 2, VCE = 0.2
    const [x, y] = npn ? [B, E] : [E, B] // base current flows x→y
    const [c1, c2] = npn ? [C, E] : [E, C] // collector current flows c1→c2
    return {
      ...base,
      stamp: (m) => {
        if (st.s === 'off') return
        m.norton(x, y, GBE, -VBE)
        if (st.s === 'act') m.lin(c1, c2, [[x, beta * GBE], [y, -beta * GBE]], -beta * GBE * VBE)
        else m.norton(c1, c2, GCE, -VCE)
      },
      update: (v) => {
        const ib = GBE * (v[x] - v[y] - VBE), vce = v[c1] - v[c2]
        let s = st.s
        if (s === 'off') { if (ib > 1e-9) s = 'act' }
        else if (ib < 0) s = 'off'
        else if (s === 'act' && vce < VCE) s = 'sat'
        else if (s === 'sat' && GCE * (vce - VCE) > beta * ib) s = 'act'
        if (s === st.s) return false
        st.s = s
        return true
      },
      i: (v) => {
        if (st.s === 'off') return 0
        const ib = GBE * (v[x] - v[y] - VBE)
        return st.s === 'act' ? beta * ib : GCE * (v[c1] - v[c2] - VCE)
      },
    }
  }

  /** 7-segment display: a red LED with its 330 Ω resistor from + to each segment pin (A B C D E F G DP). */
  private seg7(base: Pick<El, 'id' | 'kind'>, n: number[]): El {
    const [A, P, B, F, G, E, C, D, DP] = n
    const segs = [A, B, C, D, E, F, G, DP]
    const st = this.persist(base.id, { on: segs.map(() => false) })
    const g = 1 / 330, VF = 1.8
    const cur = (v: Float64Array) => segs.map((k, i) => (st.on[i] ? g * (v[P] - v[k] - VF) : 0))
    return {
      ...base,
      stamp: (m) => segs.forEach((k, i) => { if (st.on[i]) m.norton(P, k, g, -VF) }),
      update: (v) => {
        let changed = false
        segs.forEach((k, i) => {
          const next = st.on[i] ? g * (v[P] - v[k] - VF) > 0 : v[P] - v[k] > VF
          if (next !== st.on[i]) { st.on[i] = next; changed = true }
        })
        return changed
      },
      i: (v) => cur(v).reduce((a, b) => a + b, 0),
      segs: cur,
    }
  }

  /** Thyristor: gate–cathode is a diode; a small gate current latches A–K on until the anode current drops. */
  private scr(base: Pick<El, 'id' | 'kind'>, Gt: number, A: number, K: number): El {
    const st = this.persist(base.id, { gate: false, on: false })
    const GG = 1 / 1000, VG = 0.6, GON = 1 / 2, VON = 0.8, IGT = 10e-6, IHOLD = 2e-3
    const ig = (v: Float64Array) => (st.gate ? GG * (v[Gt] - v[K] - VG) : 0)
    const ia = (v: Float64Array) => (st.on ? GON * (v[A] - v[K] - VON) : 0)
    return {
      ...base,
      stamp: (m) => { if (st.gate) m.norton(Gt, K, GG, -VG); if (st.on) m.norton(A, K, GON, -VON) },
      update: (v) => {
        const gate = st.gate ? ig(v) > 0 : v[Gt] - v[K] > VG
        // Latching is decided per accepted step (commit); here only drop out if the solution has no anode current.
        const on = st.on && ia(v) > 0
        if (gate === st.gate && on === st.on) return false
        st.gate = gate; st.on = on
        return true
      },
      commit: (v) => {
        if (!st.on && ig(v) > IGT && v[A] - v[K] > VON) st.on = true
        else if (st.on && ia(v) < IHOLD) st.on = false
      },
      i: ia,
    }
  }

  /** Chips 21, 22, 23: an open-collector output that pulls OUT to − in time with the tune. */
  private soundChip(p: Placed, n: number[], degree: Map<number, number>): El {
    const part = PART[p.code]
    const pin = Object.fromEntries(part.pins!.map((q, i) => [q.name, n[i]]))
    const st = this.persist(p.id, { phase: 0, out: false, start: -1, trg: false, hld: false, pow: false })
    const neg = pin['−'], OUT = pin.OUT
    const level = (v: Float64Array, k: number): 'H' | 'L' | 'F' => {
      if (k === neg) return 'L'
      if ((degree.get(k) ?? 0) < 2) return 'F' // nothing attached
      const d = v[k] - v[neg]
      return d > 1.5 ? 'H' : d < 0.5 ? 'L' : 'F'
    }
    const tone = (f: number) => {
      if (f < 0) return Math.random() < 0.5 // noise
      if (f === 0) return false
      st.phase = (st.phase + f * DT) % 1
      return st.phase < 0.5
    }
    return {
      id: p.id, kind: part.kind,
      stamp: (m) => {
        if (part.kind === 'music') {
          m.g(pin['+'], neg, 1 / 10_000)
          m.g(pin.TRG, neg, 1e-6); m.g(pin.HLD, neg, 1e-6) // inputs pulled down
        } else if (part.kind === 'space') {
          m.g(pin['+'], neg, 1 / 10_000)
          m.g(pin.IN1, pin['+'], 1e-5); m.g(pin.IN2, pin['+'], 1e-5) // inputs pulled up
        }
        if (st.out) m.g(OUT, neg, 1 / 10)
      },
      commit: (v) => {
        const t = this.t
        if (part.kind === 'music') {
          const vs = v[pin['+']] - v[neg], pow = vs > 2
          const trg = v[pin.TRG] - v[neg] > vs / 2, hld = v[pin.HLD] - v[neg] > vs / 2
          if (pow && ((!st.pow) || (trg && !st.trg) || (hld && !st.hld))) st.start = t
          Object.assign(st, { pow, trg, hld })
          let f = st.start >= 0 ? S.noteAt(S.YOLOCHKA, t - st.start) : null
          if (f === null && st.start >= 0) {
            if (hld) { st.start = t; f = 0 } else st.start = -1
          }
          st.out = pow && tone(f ?? 0)
        } else if (part.kind === 'alarm') {
          const [i1, i2, i3] = [level(v, pin.IN1), level(v, pin.IN2), level(v, pin.IN3)]
          const mode: S.AlarmMode =
            i2 === 'H' && i3 === 'H' ? 'gun'
              : i1 === 'H' && i2 === 'H' ? 'fire'
                : i2 === 'H' && i1 === 'L' ? 'ambulance'
                  : i2 === 'H' ? 'police'
                    : i1 === 'H' ? 'slot' : null
          st.out = tone(S.alarmFreq(mode, t))
        } else {
          const vs = v[pin['+']] - v[neg]
          const in1 = v[pin.IN1] - v[neg] < vs / 2, in2 = v[pin.IN2] - v[neg] < vs / 2
          st.out = vs > 2 && tone(S.spaceFreq(in1, in2, t))
        }
      },
    }
  }

  /** Power amplifier 29: OUT = mid-supply + 20·(IN − −), clipped to the rails. */
  private amp(base: Pick<El, 'id' | 'kind'>, n: number[]): El {
    const [, P, IN, M, OUT] = n
    const G = 20, GO = 1
    const st = this.persist(base.id, { s: 'lin' as 'lin' | 'hi' | 'lo', on: false })
    const target = (v: Float64Array) => 0.5 * v[P] + (0.5 - G) * v[M] + G * v[IN]
    return {
      ...base,
      stamp: (m) => {
        m.g(P, M, 1 / 1000); m.g(IN, M, 1 / 50_000)
        if (!st.on) return
        // current from + into OUT = GO·(target − V_OUT)
        if (st.s === 'lin') m.lin(P, OUT, [[P, 0.5 * GO], [M, (0.5 - G) * GO], [IN, G * GO], [OUT, -GO]])
        else if (st.s === 'hi') m.lin(P, OUT, [[P, GO], [OUT, -GO]], -0.5 * GO)
        else m.lin(P, OUT, [[M, GO], [OUT, -GO]], 0.5 * GO)
      },
      update: (v) => {
        if (!st.on) return false
        const t = target(v), hi = v[P] - 0.5, lo = v[M] + 0.5
        const s = t > hi ? 'hi' : t < lo ? 'lo' : 'lin'
        if (s === st.s) return false
        st.s = s
        return true
      },
      commit: (v) => { st.on = v[P] - v[M] > 2 },
    }
  }

  /** FM chip 55: plays the tuned station on OUT; T seeks the next station, R resets. */
  private fm(p: Placed, n: number[]): El {
    const [P, OUT, M] = n
    const st = this.persist(p.id, { station: -1, seekUntil: 0, on: false })
    this.actions.set(p.id, (name) => {
      if (name === 'T') { st.station = (st.station + 1) % S.STATIONS.length; st.seekUntil = this.t + 0.4 }
      else st.station = -1
    })
    return {
      id: p.id, kind: 'fm',
      stamp: (m) => {
        m.g(P, M, 1 / 2000)
        if (!st.on) return
        const prog = st.station >= 0 && this.t > st.seekUntil ? S.station(st.station, this.t) : 0.4 * S.noise()
        m.norton(OUT, M, 1 / 1000, -(1 + 0.15 * prog))
      },
      commit: (v) => { st.on = v[P] - v[M] > 2 },
    }
  }
}

/** Run a circuit for a while and return the averaged levels (used by tests and previews). */
export function settle(parts: Placed[], env: Partial<Env> = {}, seconds = 0.1, engine = new Engine()): Levels {
  engine.load(parts, { magnet: false, light: true, touch: false, spin: false, ...env })
  engine.step(Math.round(seconds * 0.5 * SAMPLE_RATE))
  engine.levels()
  engine.step(Math.round(seconds * 0.5 * SAMPLE_RATE))
  return engine.levels()
}
