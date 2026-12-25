import { SAMPLE_RATE } from './sim'

/** Plays simulator samples as a gapless stream of short AudioBuffers. */
export class Speaker {
  private ctx = new AudioContext()
  private out: AudioNode
  private next = 0

  constructor() {
    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 40 // drop DC offset of the circuit
    const gain = this.ctx.createGain()
    gain.gain.value = 0.6
    hp.connect(gain).connect(this.ctx.destination)
    this.out = hp
  }

  push(samples: number[]) {
    if (!samples.length) return
    const buf = this.ctx.createBuffer(1, samples.length, SAMPLE_RATE)
    const data = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++) data[i] = Math.max(-1, Math.min(1, samples[i]))
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    src.connect(this.out)
    const now = this.ctx.currentTime
    if (this.next < now + 0.02 || this.next > now + 0.3) this.next = now + 0.06 // resync after stalls
    src.start(this.next)
    this.next += buf.duration
  }

  close() { void this.ctx.close() }
}

/** Real microphone: returns the latest captured waveform one sample at a time. */
export class Mic {
  private ctx = new AudioContext()
  private analyser = this.ctx.createAnalyser()
  private buf = new Float32Array(2048)
  private i = 0
  private stream: MediaStream | null = null

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.ctx.createMediaStreamSource(this.stream).connect(this.analyser)
    this.analyser.fftSize = this.buf.length
  }

  /** Call once per animation frame. */
  refresh() { this.analyser.getFloatTimeDomainData(this.buf); this.i = 0 }

  // shortcut: replays the last 2048-sample window at the simulator rate, not resampled; fine for claps and voice loudness.
  sample = () => this.buf[this.i++ % this.buf.length] * 4

  close() {
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx.close()
  }
}
