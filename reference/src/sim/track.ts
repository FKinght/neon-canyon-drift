export interface TrackSpec {
  id: string
  name: string
  laps: number
  width: number
  checkpoints: number[]
  points: number[][]
}

type Position = { x: number, y: number, z: number }
export interface Pose extends Position {
  yaw: number
  pitch: number
  curvature: number
}

export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
export const wrap = (x: number, n: number) => ((x % n) + n) % n
export const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x))
export const mix = (x: number, y: number, f: number) => x + (y - x) * f

// Positive yaw points right, zero faces -Z. Distances along the closed path are in metres.
export class Track {
  readonly length: number
  readonly gates: number[]
  private readonly table: Pose[] = []

  constructor(readonly spec: TrackSpec) {
    const p = spec.points
    if (p.length < 4 || spec.width <= 0 || spec.laps < 1 || spec.checkpoints[0] !== 0 ||
        spec.checkpoints.some((f, i, all) => f >= 1 || (i > 0 && all[i - 1] >= f))) {
      throw new Error('Invalid circuit')
    }
    const path: Position[] = []
    const arc: number[] = [0]
    const steps = 192
    for (let i = 0; i <= p.length * steps; i++) {
      const j = Math.floor(i / steps)
      const t = (i % steps) / steps
      const [a, b, c, d] = [-1, 0, 1, 2].map(k => p[wrap(j + k, p.length)])
      const coord = (k: number) => b[k] + 0.5 * t * (c[k] - a[k] + t *
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
      const pt = { x: coord(0), y: coord(1), z: coord(2) }
      if (i) {
        const prev = path[i - 1]
        arc.push(arc[i - 1] + Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z))
      }
      path.push(pt)
    }
    this.length = arc[arc.length - 1]
    this.gates = spec.checkpoints.map(f => f * this.length)
    // Resample once at equal arc lengths. This makes a pose query O(1) even at the seam.
    const count = Math.ceil(this.length * 2)
    const spacing = this.length / count
    for (let i = 0, j = 0; i < count; i++) {
      const s = i * spacing
      while (arc[j + 1] < s) j++
      const f = (s - arc[j]) / (arc[j + 1] - arc[j])
      const a = path[j], b = path[j + 1]
      this.table.push({
        x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: mix(a.z, b.z, f),
        yaw: 0, pitch: 0, curvature: 0,
      })
    }
    const at = (i: number) => this.table[wrap(i, count)]
    this.table.forEach((pt, i) => {
      const a = at(i - 2), b = at(i + 2)
      pt.yaw = Math.atan2(b.x - a.x, a.z - b.z)
      pt.pitch = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z))
    })
    this.table.forEach((pt, i) => {
      pt.curvature = angle(at(i + 5).yaw - at(i - 5).yaw) / (10 * spacing)
    })
  }

  sample(s: number, lateral = 0): Pose {
    const n = this.table.length
    const v = wrap(s, this.length) * n / this.length
    const i = Math.floor(v)
    const a = this.table[i % n], b = this.table[(i + 1) % n]
    const f = v - i
    const yaw = a.yaw + angle(b.yaw - a.yaw) * f
    return {
      x: mix(a.x, b.x, f) + Math.cos(yaw) * lateral,
      y: mix(a.y, b.y, f),
      z: mix(a.z, b.z, f) + Math.sin(yaw) * lateral,
      yaw, pitch: mix(a.pitch, b.pitch, f), curvature: mix(a.curvature, b.curvature, f),
    }
  }
}
