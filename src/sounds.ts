// Behavioral sound programs for the kit's chips. All public-domain tunes.

const NOTE: Record<string, number> = {
  C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, Bb4: 466, B4: 494,
  C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, R: 0,
}

type Tune = [freq: number, seconds: number][]
const tune = (s: string, beat: number): Tune =>
  s.trim().split(/\s+/).map((tok) => {
    const [n, len = '1'] = tok.split(':')
    return [NOTE[n], Number(len) * beat]
  })

// "В лесу родилась ёлочка" (Л. Бекман, 1905).
export const YOLOCHKA = tune(`
  C4 A4 A4 G4 A4 F4 C4 C4 C4 A4 A4 Bb4 G4 C5:3
  C5 D4 D4 Bb4 Bb4 A4 G4 F4 C4 A4 A4 G4 A4 F4:3 R`, 0.22)

// "Во поле берёза стояла" (folk).
export const BERYOZA = tune(`
  A4 A4 A4 A4 G4 F4 F4 E4 D4:2 R
  A4 A4 C5 A4 G4 G4 F4 F4 E4 D4:2 R`, 0.25)

const length = (t: Tune) => t.reduce((s, [, d]) => s + d, 0)

/** Frequency of the tune at time t (0 = rest), or null after the end. */
export function noteAt(t: Tune, time: number): number | null {
  if (time < 0) return null
  for (const [f, d] of t) {
    if (time < d * 0.9) return f
    if (time < d) return 0 // short gap between notes
    time -= d
  }
  return null
}

export const tuneLength = length

const tri = (x: number) => 4 * Math.abs(x - Math.floor(x + 0.5)) - 1
const frac = (x: number) => x - Math.floor(x)

export type AlarmMode = 'police' | 'gun' | 'fire' | 'ambulance' | 'slot' | null

/** Alarm chip 22: tone frequency (0 = silent gap, -1 = noise) at time t. */
export function alarmFreq(mode: AlarmMode, t: number): number {
  switch (mode) {
    case 'police': return 750 + 450 * tri(t * 1.6)
    case 'fire': return 650 + 500 * tri(t / 3.5)
    case 'ambulance': return Math.floor(t * 1.8) % 2 ? 960 : 720
    case 'gun': return frac(t * 11) < 0.35 ? -1 : 0
    case 'slot': return [523, 659, 784, 1047, 880][Math.floor(t * 14) % 5]
    default: return 0
  }
}

/** Star Wars chip 23: laser zaps on IN1, gun bursts on IN2, explosion when both. */
export function spaceFreq(in1: boolean, in2: boolean, t: number): number {
  if (in1 && in2) return frac(t * 0.7) < 0.6 ? -1 : 0
  if (in1) return 2200 * Math.pow(0.12, frac(t * 4)) + 200
  if (in2) return frac(t * 9) < 0.4 ? -1 : 0
  return 0
}

/** Radio station programs as a waveform in -1..1. */
export function station(k: number, t: number): number {
  if (k === 2) {
    // "speech": noise shaped into syllables
    const env = Math.max(0, Math.sin(t * Math.PI * 4.3)) * (frac(t / 2.5) < 0.8 ? 1 : 0)
    return env * (Math.random() * 2 - 1) * 0.7
  }
  const melody = k === 0 ? YOLOCHKA : BERYOZA
  const f = noteAt(melody, t % length(melody)) ?? 0
  return f ? tri(t * f) : 0
}

export const STATIONS = [0.2, 0.5, 0.8]

export const noise = () => Math.random() * 2 - 1
