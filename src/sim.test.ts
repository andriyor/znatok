import { describe, expect, it } from 'vitest'
import { PRESETS } from './data/presets'
import { Engine, SAMPLE_RATE, settle, type Env, type Placed } from './sim'

const switched = (parts: Placed[], on = true, codes = [15]) => parts.map((p) => (codes.includes(p.code) ? { ...p, on } : p))
const lvl = (parts: Placed[], code: number, env: Partial<Env> = {}, seconds = 0.05) => {
  const r = settle(parts, env, seconds)
  return parts.filter((p) => p.code === code).map((p) => r.parts[p.id]?.level ?? 0)
}
const OFF = 1e-3

describe('basic circuits behave as the manual says', () => {
  it('1: lamp lights only when the switch is closed', () => {
    expect(lvl(switched(PRESETS[1], false), 18)[0]).toBeLessThan(OFF)
    expect(lvl(switched(PRESETS[1]), 18)[0]).toBeGreaterThan(0.5)
  })
  it('2: lamp follows the magnet near the reed switch', () => {
    expect(lvl(PRESETS[2], 18)[0]).toBeLessThan(OFF)
    expect(lvl(PRESETS[2], 18, { magnet: true })[0]).toBeGreaterThan(0.5)
  })
  it('5 and 6: series and parallel lamp + motor both run', () => {
    for (const n of [5, 6]) {
      expect(lvl(switched(PRESETS[n]), 18)[0]).toBeGreaterThan(0.3)
      expect(lvl(switched(PRESETS[n]), 24)[0]).toBeGreaterThan(0.3)
      expect(lvl(switched(PRESETS[n], false), 24)[0]).toBeLessThan(OFF)
    }
  })
  it('7 and 8: LED lights but the series lamp stays dark; reversed LED blocks', () => {
    expect(lvl(switched(PRESETS[7]), 17)[0]).toBeGreaterThan(0.5)
    expect(lvl(switched(PRESETS[7]), 18)[0]).toBeLessThan(0.05)
    expect(lvl(switched(PRESETS[8]), 17)[0]).toBeLessThan(OFF)
  })
  it('10: magnet moves the light from the LED to the lamp', () => {
    const parts = switched(PRESETS[10])
    expect(lvl(parts, 17)[0]).toBeGreaterThan(0.5)
    expect(lvl(parts, 18, { magnet: true })[0]).toBeGreaterThan(0.5)
    expect(lvl(parts, 17, { magnet: true })[0]).toBeLessThan(OFF)
  })
  it('11: the motor does not start in series with an LED', () => {
    expect(lvl(switched(PRESETS[11]), 24)[0]).toBe(0)
  })
  it('12: the magnet makes the lamp brighter', () => {
    const parts = switched(PRESETS[12])
    expect(lvl(parts, 18, { magnet: true })[0]).toBeGreaterThan(lvl(parts, 18)[0] + 0.2)
  })
  it('15: reversing the motor reverses the propeller', () => {
    expect(lvl(switched(PRESETS[14], true, [14]), 24)[0]).toBeLessThan(-0.3)
    expect(lvl(switched(PRESETS[15], true, [14]), 24)[0]).toBeGreaterThan(0.3)
  })
  it('205/206/209: resistor limits LED current, LEDs show battery polarity', () => {
    expect(lvl(switched(PRESETS[205]), 17)[0]).toBeGreaterThan(0.2)
    expect(lvl(switched(PRESETS[205]), 26)[0]).toBeGreaterThan(0.2)
    const [green] = lvl(switched(PRESETS[206]), 26), [red] = lvl(switched(PRESETS[206]), 17)
    expect(green).toBeGreaterThan(red * 3)
    expect(lvl(PRESETS[209], 17)[0]).toBeGreaterThan(0.2)
    expect(lvl(PRESETS[209], 26)[0]).toBeLessThan(OFF)
  })
  it('210/211: both lamps light in series and in parallel', () => {
    for (const n of [210, 211]) for (const code of [18, 27]) expect(lvl(switched(PRESETS[n]), code)[0]).toBeGreaterThan(0.05)
  })
  it('flags a battery shorted by a wire', () => {
    const r = settle([{ id: 'b', code: 19, a: [0, 0], b: [0, 2] }, { id: 'w', code: 3, a: [0, 0], b: [0, 2] }])
    expect(r.short).toBe(true)
  })
})

describe('transistors, capacitors and chips', () => {
  it('119: the rheostat controls the lamp through the transistors', () => {
    const at = (pos: number) => lvl(switched(PRESETS[119]).map((p) => (p.code === 53 ? { ...p, pos } : p)), 27)[0]
    expect(at(0.05)).toBeGreaterThan(0.3)
    expect(at(0.95)).toBeLessThan(0.05)
  })
  it('216: the capacitor charges through the red LED, then stops', () => {
    const e = new Engine()
    const parts = switched(PRESETS[216], true, [14])
    const red = parts.find((p) => p.code === 17)!.id
    settle(parts, {}, 0.05, e)
    const early = e.levels().parts[red]
    e.step(SAMPLE_RATE * 0.1)
    const start = e.levels().parts[red].current
    e.step(SAMPLE_RATE * 3)
    e.levels()
    e.step(SAMPLE_RATE * 0.1)
    const later = e.levels().parts[red].current
    expect(early === undefined || start > 0).toBe(true)
    expect(start).toBeGreaterThan(0.002)
    expect(later).toBeLessThan(start / 5)
  })
  it('233: transistors + piezo oscillate and the speaker sounds', () => {
    expect(lvl(switched(PRESETS[233]), 20, {}, 0.3)[0]).toBeGreaterThan(0.1)
    expect(lvl(switched(PRESETS[233], false), 20, {}, 0.3)[0]).toBeLessThan(OFF)
  })
  it('18: music chip plays when switched on', () => {
    expect(lvl(switched(PRESETS[18]), 20, {}, 0.5)[0]).toBeGreaterThan(0.1)
  })
  it('39: alarm chip sounds with IN2 high and is silent without inputs', () => {
    expect(lvl(switched(PRESETS[39]), 20, {}, 0.3)[0]).toBeGreaterThan(0.1)
    const noInputs = switched(PRESETS[39]).filter((p, i) => !(p.code === 3 && i === 2))
    expect(lvl(noInputs, 20, {}, 0.3)[0]).toBeLessThan(OFF)
  })
  it('56: Star Wars chip sounds when an input is switched to minus', () => {
    expect(lvl(switched(PRESETS[56]), 20, {}, 0.3)[0]).toBeGreaterThan(0.1)
    expect(lvl(switched(PRESETS[56], false, [15, 14]), 20, {}, 0.3)[0]).toBeLessThan(OFF)
  })
  it('319: FM chip + power amp play a station after pressing T', () => {
    const e = new Engine()
    const parts = switched(PRESETS[319])
    settle(parts, {}, 0.1, e)
    e.action(parts.find((p) => p.code === 55)!.id, 'T')
    e.step(SAMPLE_RATE * 0.6)
    e.levels()
    e.step(SAMPLE_RATE * 0.3)
    expect(e.levels().parts[parts.find((p) => p.code === 20)!.id].level).toBeGreaterThan(0.1)
  })
  it('201: AM radio is louder when tuned to a station', () => {
    const at = (pos: number) => lvl(switched(PRESETS[201]).map((p) => (p.code === 54 ? { ...p, pos } : p)), 20, {}, 0.5)[0]
    const tuned = at(0.5), off = at(0.35)
    console.log('AM speaker level tuned/off', tuned.toFixed(3), off.toFixed(3))
    expect(tuned).toBeGreaterThan(off)
  })
  it('runs faster than real time on the biggest circuit', () => {
    const e = new Engine()
    e.load(switched(PRESETS[201]), { magnet: false, light: true, touch: false, spin: false })
    const t0 = performance.now()
    e.step(SAMPLE_RATE)
    const ms = performance.now() - t0
    console.log(`201: 1 s of circuit time in ${ms.toFixed(0)} ms`)
    expect(ms).toBeLessThan(600)
  })
})

describe('book 1 figures (999 kit parts)', () => {
  const on = (id: string, codes: number[]) => PRESETS[id].map((p) => (codes.includes(p.code) ? { ...p, on: true } : p))
  const lit = (id: string, codes: number[], code: number) => {
    const ps = on(id, codes), l = settle(ps, {}, 0.1)
    return ps.filter((p) => p.code === code).some((p) => l.parts[p.id]?.level > 0.1)
  }

  it('logic gates follow their truth tables', () => {
    const table = (id: string, out: number) => [[], [15], [14], [15, 14]].map((c) => lit(id, c, out))
    expect(table('20.1', 18)).toEqual([true, false, true, false]) // NOT of the switch
    expect(table('20.2', 26)).toEqual([false, true, true, true])
    expect(table('20.3', 26)).toEqual([false, false, false, true])
    expect(table('20.4', 26)).toEqual([true, true, true, false])
    expect(table('20.5', 26)).toEqual([true, false, false, false])
  })

  it('diode passes current one way only', () => {
    expect(lit('13.3', [15], 18)).toBe(true)
    const reversed = on('13.3', [15]).map((p) => (p.code === 57 ? { ...p, a: p.b!, b: p.a } : p))
    expect(settle(reversed, {}, 0.1).parts[reversed[1].id].level).toBeLessThan(0.01)
  })

  it('thyristor latches after a touch', () => {
    const e = new Engine(), ps = on('15.2', [15]), lamp = ps.find((p) => p.code === 27)!.id
    const env = { magnet: false, light: true, touch: false, spin: false }
    e.load(ps, env); e.step(1000); expect(e.levels().parts[lamp].level).toBeLessThan(0.01)
    e.load(ps, { ...env, touch: true }); e.step(1000); e.levels()
    e.load(ps, env); e.step(1000); expect(e.levels().parts[lamp].level).toBeGreaterThan(0.3)
  })

  it('galvanometer reads µA and the 7-segment shows L', () => {
    expect(settle(on('9.5', [15]), {}, 0.1).parts['9.5-1'].current).toBeCloseTo(3 / 16_000, 4)
    const segs = settle(on('19.2', [15]), {}, 0.1).parts['19.2-0'].segs!.map((x) => x > 0.5)
    expect(segs).toEqual([false, false, false, true, true, true, false, false]) // D E F
  })
})
