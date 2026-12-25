import { describe, expect, it } from 'vitest'
import { PRESETS } from './data/presets'
import { simulate, type Placed } from './sim'

const off = { magnet: false, light: true }
const withSwitch = (parts: Placed[], on: boolean) => parts.map((p) => (p.code === 15 ? { ...p, on } : p))
const level = (parts: Placed[], code: number, env = off) => {
  const r = simulate(parts, env)
  return parts.filter((p) => p.code === code).map((p) => r.parts[p.id].level)
}

describe('manual circuits behave as described', () => {
  it('1: lamp lights only when the switch is closed', () => {
    expect(level(withSwitch(PRESETS[1], false), 18)[0]).toBeLessThan(1e-6)
    expect(level(withSwitch(PRESETS[1], true), 18)[0]).toBeGreaterThan(0.5)
  })
  it('2: lamp follows the magnet near the reed switch', () => {
    expect(level(PRESETS[2], 18)[0]).toBeLessThan(1e-6)
    expect(level(PRESETS[2], 18, { ...off, magnet: true })[0]).toBeGreaterThan(0.5)
  })
  it('3: motor spins forward when switched on', () => {
    expect(level(withSwitch(PRESETS[3], true), 24)[0]).toBeGreaterThan(0.5)
  })
  it('5 and 6: series and parallel lamp + motor both run', () => {
    for (const n of [5, 6]) {
      const parts = withSwitch(PRESETS[n], true)
      expect(level(parts, 18)[0]).toBeGreaterThan(0.3)
      expect(level(parts, 24)[0]).toBeGreaterThan(0.3)
      expect(level(withSwitch(PRESETS[n], false), 24)[0]).toBeLessThan(1e-6)
    }
  })
  it('7: LED lights but the series lamp stays dark', () => {
    const parts = withSwitch(PRESETS[7], true)
    expect(level(parts, 17)[0]).toBeGreaterThan(0.5)
    expect(level(parts, 18)[0]).toBeLessThan(0.05)
  })
  it('8: reversed LED blocks current', () => {
    const parts = withSwitch(PRESETS[8], true)
    expect(level(parts, 17)[0]).toBeLessThan(1e-6)
    expect(level(parts, 18)[0]).toBeLessThan(1e-6)
  })
  it('flags a battery shorted by a wire', () => {
    const r = simulate([{ id: 'b', code: 19, a: [0, 0], b: [0, 2] }, { id: 'w', code: 3, a: [0, 0], b: [0, 2] }], off)
    expect(r.short).toBe(true)
  })
})
