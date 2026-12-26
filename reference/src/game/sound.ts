import type { Race } from '../sim/race.js'
import { random } from './paint.js'

// No remote recordings or music. Everything comes from oscillators and filtered noise.
export class Sound {
  muted = false
  private ctx?: AudioContext
  private master?: GainNode
  private motor?: GainNode
  private tones: OscillatorNode[] = []
  private tire?: GainNode
  private jet?: GainNode
  private noise?: AudioBuffer
  private count = 0
  private passed = 0
  private hits = 0
  private finished = false
  private failed = false

  get status() { return this.ctx?.state ?? 'silent' }

  unlock() {
    if (this.failed) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
      return
    }
    try {
      const c = this.ctx = new AudioContext()
      const out = this.master = c.createGain()
      out.gain.value = this.muted ? 0 : 0.28
      out.connect(c.destination)
      const engine = this.motor = c.createGain()
      engine.gain.value = 0
      const filter = c.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 740
      engine.connect(filter).connect(out)
      for (const type of ['triangle', 'sawtooth', 'sine'] as const) {
        const osc = c.createOscillator()
        osc.type = type
        osc.connect(engine)
        osc.start()
        this.tones.push(osc)
      }
      const buf = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
      const data = buf.getChannelData(0), rand = random(417)
      for (let i = 0; i < data.length; i++) data[i] = 2 * rand() - 1
      const loop = (hz: number, q: number) => {
        const src = c.createBufferSource(), band = c.createBiquadFilter(), level = c.createGain()
        src.buffer = buf
        src.loop = true
        band.type = 'bandpass'
        band.frequency.value = hz
        band.Q.value = q
        level.gain.value = 0
        src.connect(band).connect(level).connect(out)
        src.start()
        return level
      }
      this.tire = loop(1730, 2.8)
      this.jet = loop(630, 0.57)
      if (c.state === 'suspended') void c.resume().catch(() => {})
    } catch {
      this.failed = true
    }
  }

  toggle() {
    this.muted = !this.muted
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.012)
    }
  }

  private pulse(hz: number, end: number, duration: number, offset = 0) {
    const c = this.ctx!, now = c.currentTime + offset
    const osc = c.createOscillator(), volume = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(end, now + duration)
    volume.gain.setValueAtTime(0, now)
    volume.gain.linearRampToValueAtTime(0.52, now + 0.01)
    volume.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(volume).connect(this.master!)
    osc.start(now)
    osc.stop(now + duration + 0.01)
  }

  private crash() {
    const c = this.ctx!, src = c.createBufferSource(), vol = c.createGain()
    src.buffer = this.noise!
    src.playbackRate.value = 0.39
    vol.gain.setValueAtTime(0.7, c.currentTime)
    vol.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.31)
    src.connect(vol).connect(this.master!)
    src.start()
    src.stop(c.currentTime + 0.32)
    this.pulse(108, 31, 0.24)
  }

  sync(race: Race, throttle: boolean) {
    if (!this.ctx || this.failed) return
    const { car, phase } = race, now = this.ctx.currentTime
    const counting = phase === 'countdown', on = phase === 'racing'
    const speed = Math.abs(car.speed)
    const rpm = 39 + speed * 1.32 + (speed % 14) * 2.65 + (throttle ? 11 : 0)
    this.tones.forEach((osc, i) => osc.frequency.setTargetAtTime(rpm * [1, 1.017, 2][i], now, 0.053))
    this.motor!.gain.setTargetAtTime(on ? (throttle ? 0.155 : 0.077) : counting ? 0.062 : 0, now, 0.047)
    this.tire!.gain.setTargetAtTime(on && car.drifting ? 0.6 : 0, now, 0.037)
    this.jet!.gain.setTargetAtTime(on && car.boosting ? 0.98 : 0, now, 0.055)
    const count = Math.ceil(race.countdown / 60)
    if (count !== this.count) {
      if (counting) this.pulse(525, 489, 0.19)
      if (on) this.pulse(946, 1040, 0.42)
    }
    if (car.hits > this.hits) this.crash()
    if (race.passed > this.passed && on) this.pulse(690, 1440, 0.32)
    if (phase === 'finished' && !this.finished) {
      this.pulse(386, 1520, 0.54)
      this.pulse(2050, 540, 0.61, 0.24)
    }
    this.finished = phase === 'finished'
    this.count = count
    this.hits = car.hits
    this.passed = race.passed
  }
}
