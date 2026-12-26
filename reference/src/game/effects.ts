import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
} from 'three'
import type { Race } from '../sim/race.js'
import { random } from './paint.js'

interface Spark {
  x: number, y: number, z: number
  vx: number, vy: number, vz: number
  life: number
}

function dynamic(size: number) {
  return new BufferAttribute(new Float32Array(size), 3).setUsage(DynamicDrawUsage)
}

// Fixed pools. Wheel trails live in world coordinates, sparks are ballistic line segments.
export class Effects {
  readonly group = new Group()
  private rand = random(724)
  private trails = dynamic(18 * 220)
  private cursor = 0
  private previous: number[] = []
  private sparks: Spark[] = []
  private lines = dynamic(6 * 120)
  private colors = dynamic(6 * 120)

  constructor() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', this.trails)
    const rubber = new Mesh(geo, new MeshBasicMaterial({
      color: 0x100d1e, transparent: true, opacity: 0.78, depthWrite: false, side: DoubleSide,
    }))
    rubber.frustumCulled = false
    rubber.material.forceSinglePass = true
    this.group.add(rubber)
    const particles = new BufferGeometry()
    particles.setAttribute('position', this.lines)
    particles.setAttribute('color', this.colors)
    const segments = new LineSegments(particles, new LineBasicMaterial({ vertexColors: true }))
    segments.frustumCulled = false
    this.group.add(segments)
  }

  clear() {
    this.sparks.length = this.previous.length = 0
    this.cursor = 0
    for (const attr of [this.trails, this.lines]) {
      attr.array.fill(0)
      attr.needsUpdate = true
    }
  }

  step(race: Race, dt: number) {
    const v = race.car
    const sliding = v.drifting || Math.abs(v.slip) > 0.12
    const impact = v.impact > 0.55
    if (!sliding) this.previous.length = 0
    if (!sliding && !impact && !this.sparks.length) return
    const p = race.track.sample(v.s, v.d)
    const yaw = p.yaw + v.heading + v.slip
    const c = Math.cos(yaw), s = Math.sin(yaw)
    for (const side of [-1, 1]) {
      const x = p.x + c * side * 0.93 - s * 1.5, z = p.z + s * side * 0.93 + c * 1.5
      const y = p.y + 0.074 - p.pitch * 1.5
      const start = side < 0 ? 0 : 6
      if (sliding) {
        const now = [x - 0.109 * c, y, z - 0.109 * s, x + 0.109 * c, y, z + 0.109 * s]
        if (this.previous.length > start) {
          const vertex = (k: number, arr: number[], n: number) => {
            this.trails.setXYZ(this.cursor * 6 + k, arr[n], arr[n + 1], arr[n + 2])
          }
          vertex(0, this.previous, start)
          vertex(1, this.previous, start + 3)
          vertex(2, now, 3)
          vertex(3, this.previous, start)
          vertex(4, now, 3)
          vertex(5, now, 0)
          this.trails.needsUpdate = true
          this.cursor = (this.cursor + 1) % 220
        }
        this.previous.splice(start, 6, ...now)
      }
      if (!sliding && !(impact && Math.sign(v.d) === side)) continue
      const count = impact ? 9 : 3
      for (let j = 0; j < count && this.sparks.length < 120; j++) {
        const r = this.rand
        const out = side * (1.6 + r() * 5)
        const back = 1 + r() * 6
        this.sparks.push({
          x, y: y + (impact ? 0.49 : 0.19), z,
          vx: out * c - back * s, vy: r() * (impact ? 4 : 2.6), vz: out * s + back * c,
          life: 0.06 + r() * 0.23,
        })
      }
    }
    this.lines.array.fill(0)
    let n = 0
    const hot = new Color(0xfff09a), cold = new Color(0xff4926)
    this.sparks = this.sparks.filter(pt => {
      pt.life -= dt
      if (pt.life < 0) return false
      pt.x += dt * pt.vx
      pt.y += dt * pt.vy
      pt.z += dt * pt.vz
      pt.vy -= dt * 13
      const f = Math.min(1, pt.life * 5)
      this.lines.setXYZ(n, pt.x, pt.y, pt.z)
      this.colors.setXYZ(n++, hot.r * f, hot.g * f, hot.b * f)
      this.lines.setXYZ(n, pt.x + pt.vx * 0.057, pt.y + pt.vy * 0.057, pt.z + pt.vz * 0.057)
      this.colors.setXYZ(n++, cold.r * f, cold.g * f, cold.b * f)
      return true
    })
    this.lines.needsUpdate = this.colors.needsUpdate = true
  }
}
