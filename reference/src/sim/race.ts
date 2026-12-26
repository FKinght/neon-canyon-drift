import { Track, clamp, mix, wrap } from './track.js'
import { advance, DT, neutral, spawn } from './vehicle.js'
import type { Input, VehicleSpec } from './vehicle.js'

export type Phase = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished'
// Time, local progress, offset, body yaw, speed and boost. Ten samples per second.
export type Frame = [number, number, number, number, number, number]
export interface Ghost {
  time: number
  frames: Frame[]
}
export interface Records {
  lap: Ghost | null
  total: number | null
}
export const emptyRecords = (): Records => ({ lap: null, total: null })

export function ghostAt(ghost: Ghost | null, time: number): Frame | null {
  if (!ghost || time > ghost.time || time < 0) return null
  const frames = ghost.frames
  let low = 0, high = frames.length - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (frames[mid][0] > time) high = mid
    else low = mid
  }
  const a = frames[low], b = frames[high]
  const fraction = clamp((time - a[0]) / Math.max(1e-7, b[0] - a[0]), 0, 1)
  // A reset or time penalty is a discontinuity. Never fly through the intervening section.
  const f = b[0] - a[0] > 0.35 && fraction < 1 ? 0 : fraction
  return [time, mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f),
    mix(a[4], b[4], f), a[5]]
}

export class Race {
  phase: Phase = 'menu'
  car = spawn()
  countdown = 0
  ticks = 0
  penalties = 0
  passed = 0
  lastGate = 0
  lastSplit = 0
  total = 0
  resets = 0
  laps: number[] = []
  newLap = false
  newTotal = false
  private frames: Frame[] = []

  constructor(readonly track: Track, readonly spec: VehicleSpec, readonly records = emptyRecords()) {}

  get lap() { return Math.min(this.laps.length + 1, this.track.spec.laps) }
  get lapTime() { return this.phase === 'finished' ? this.laps[this.laps.length - 1] : this.total - this.lastSplit }
  get next() { return (this.passed + 1) % this.track.gates.length }
  get progress() { return wrap(this.car.s, this.track.length) }
  get best() { return this.records.lap?.time ?? null }
  get ghost() { return ghostAt(this.records.lap, this.lapTime) }
  get targetS() { return this.track.length * (this.laps.length + (this.next === 0 ? 1 : 0)) + this.track.gates[this.next] }

  start() {
    if (this.phase !== 'menu' && this.phase !== 'finished') return
    this.phase = 'countdown'
    this.countdown = 180
    this.car = spawn()
    this.lastGate = this.lastSplit = this.passed = this.ticks = this.total = this.penalties = this.resets = 0
    this.laps = []
    this.newLap = this.newTotal = false
    this.frames = [this.frame(0, 0)]
  }

  pause() {
    if (this.phase === 'paused') this.phase = 'racing'
    else if (this.phase === 'racing') this.phase = 'paused'
  }

  reset() {
    if (this.phase !== 'racing') return
    const { nitro, hits } = this.car
    this.car = { ...spawn(this.lastGate), nitro, hits }
    this.resets++
    this.penalties += this.spec.resetPenalty
    this.total = this.ticks * DT + this.penalties
    this.record()
  }

  private frame(time = this.lapTime, s = this.car.s - this.laps.length * this.track.length): Frame {
    const v = this.car
    return [time, s, v.d, v.heading + v.slip, v.speed, Number(v.boosting)]
  }

  private record() {
    // Bound memory during exceptionally long idle sessions. Keep the timing endpoints.
    if (this.frames.length < 18000 && this.lapTime > this.frames[this.frames.length - 1][0]) {
      this.frames.push(this.frame())
    }
  }

  step(input: Input = neutral()) {
    if (this.phase === 'countdown') {
      if (--this.countdown === 0) this.phase = 'racing'
      return
    }
    if (this.phase !== 'racing') return
    const prev = this.car.s
    advance(this.car, input, this.spec, this.track.sample(prev).curvature, this.track.spec.width)
    this.total = ++this.ticks * DT + this.penalties
    const target = this.targetS
    // Absolute, ordered thresholds also prevent farming a gate by reversing across it.
    if (prev < target && this.car.s >= target) {
      const finish = this.next === 0
      this.passed++
      this.lastGate = target
      this.car.nitro = Math.min(100, this.car.nitro + this.spec.gateCharge)
      if (finish) {
        const split = this.total - DT * (this.car.s - target) / (this.car.s - prev)
        const time = split - this.lastSplit
        this.frames.push(this.frame(time, this.track.length))
        this.laps.push(time)
        this.lastSplit = split
        this.newLap = time < (this.best ?? Infinity)
        if (this.newLap) this.records.lap = { time, frames: this.frames }
        this.frames = [this.frame(0, 0)]
        if (this.laps.length === this.track.spec.laps) {
          this.phase = 'finished'
          this.total = split
          this.newTotal = split < (this.records.total ?? Infinity)
          if (this.newTotal) this.records.total = split
          return
        }
      }
    }
    if (this.ticks % 6 === 0) this.record()
  }

  snapshot() {
    const { car, track } = this
    const pose = track.sample(car.s, car.d)
    const ghost = this.ghost
    return {
      phase: this.phase, countdown: Math.ceil(this.countdown / 60), ticks: this.ticks,
      totalTime: this.total, lapTime: this.lapTime, lap: this.lap, laps: [...this.laps],
      bestLap: this.best, bestTotal: this.records.total, trackLength: track.length,
      nextCP: this.next, passed: this.passed, lastGate: this.lastGate, resets: this.resets,
      speed: car.speed, speedKmh: Math.abs(car.speed * 3.6), distance: car.s, progress: this.progress,
      offset: car.d, roadHalfWidth: track.spec.width / 2, x: pose.x, y: pose.y, z: pose.z,
      steering: car.steer, heading: car.heading, slip: car.slip, drift: car.drifting,
      nitro: car.nitro, boosting: car.boosting, collisions: car.hits, impact: car.impact,
      ghostSamples: this.records.lap?.frames.length ?? 0, ghostDistance: ghost?.[1] ?? null,
    }
  }
}
