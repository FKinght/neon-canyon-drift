import { Group, MeshBasicMaterial } from 'three'
import type { Track, Pose } from '../sim/track.js'
import { angle, wrap } from '../sim/track.js'
import { Batch, local } from './mesh.js'
import { bannerMap, glowMap, roadMap, shoulderMap, stoneMap, washMap } from './paint.js'
import { outcrops } from './canyon.js'
import { landmarks, openSection } from './landmarks.js'

const ink = 0x15152d
const pink = 0xff257c
const cyan = 0x17ebff

function stripe(b: Batch, a: Pose, c: Pose, left: number, right: number, y: number,
    color: number, v0 = 0, v1 = 1) {
  b.quad(local(a, left, y), local(a, right, y), local(c, right, y), local(c, left, y), color, 0, v0, 1, v1)
}

function banner(b: Batch, p: Pose, row: number, y: number, w: number, h: number, z: number) {
  b.quad(local(p, -w, y, z), local(p, w, y, z), local(p, w, y + h, z),
    local(p, -w, y + h, z), 0xffffff, 0, 1 - (row + 1) / 8 + 0.001, 1, 1 - row / 8 - 0.001)
}

function rail(b: Batch, lamps: Batch, a: Pose, c: Pose, side: number, index: number, r: number) {
  const d = side * r
  const color = side < 0 ? pink : cyan
  const light = side < 0 ? 0xffacc8 : 0xc2ffff
  const panel = (x: number, lo: number, hi: number, col: number) => {
    b.quad(local(a, x, lo), local(c, x, lo), local(c, x, hi), local(a, x, hi), col)
  }
  panel(d, -1.3, 0.22, 0x131228)
  panel(d, 0.22, 0.56, index % 4 === 0 ? 0x463957 : 0x26213d)
  panel(d, 0.56, 0.7, 0x756184)
  panel(d, 0.7, 0.95, color)
  if (index % 4 !== 0) panel(d - side * 0.012, 0.76, 0.87, light)
  panel(d, 0.95, 1.12, 0x17142f)
  stripe(b, a, c, d, d + side * 0.35, 1.12, 0x797192)
  stripe(b, a, c, d - side * 0.96, d - side * 0.81, 0.035, color)
  if (index % 2 === 0) {
    b.box(d - side * 0.07, 0.61, 0, 0.24, 1.28, 0.22, ink, a)
    b.box(d - side * 0.085, 1.15, 0, 0.26, 0.16, 0.26, light, a)
  }
  if (index % 9 === 0) {
    const x = d + side * 0.15
    b.box(x, 1.95, 0, 0.17, 3.95, 0.23, ink, a)
    b.box(x, 3.3, 0, 0.2, 1.17, 0.28, color, a)
    b.box(x, 3.3, 0.16, 0.12, 1.09, 0.04, light, a)
    lamps.quad(local(a, x - 1.7, 1.2, 0.22), local(a, x + 1.7, 1.2, 0.22),
      local(a, x + 1.7, 5.6, 0.22), local(a, x - 1.7, 5.6, 0.22), color)
  }
}

function arrows(b: Batch, p: Pose, side: number, r: number) {
  const d = (r + 0.68) * side
  const point = (z: number, y: number, inset = 0) => local(p, d - side * inset, y, z)
  // Roadside chevrons point towards the tangent of the next turn.
  b.quad(point(-4, 1.35), point(4, 1.35), point(4, 3.45), point(-4, 3.45), 0x191329)
  for (const dir of [-1, 1]) {
    b.box(d, 0.7, dir * 2.7, 0.19, 1.4, 0.2, ink, p)
    b.quad(point(-4, 2.4 + dir, 0.02), point(4, 2.4 + dir, 0.02),
      point(4, 2.4 + dir * 0.92, 0.02), point(-4, 2.4 + dir * 0.92, 0.02), 0xff4596)
    for (let i = -3; i <= 3; i += 1.5) {
      b.quad(point(i - 0.65, 2.4, 0.04), point(i + 0.1, 2.4, 0.04),
        point(i + 0.65, 2.4 + dir * 0.8, 0.04), point(i - 0.1, 2.4 + dir * 0.8, 0.04), 0xffde63)
    }
  }
}

function arch(p: Pose, solid: Batch, lamps: Batch, r: number, gate = -1) {
  const lit = new Batch()
  const finish = gate === 0
  const wide = gate >= 0 ? 0.92 : 0.38
  const h = gate >= 0 ? 6.9 : 7.9
  for (const sign of [-1, 1]) {
    const color = sign < 0 ? pink : cyan
    const x = sign * (r + 0.51)
    solid.box(x, 1.62, 0, wide + 0.32, 4.04, wide + 0.83, ink, p)
    solid.box(x, 2, 0, wide, 4, wide, 0x594467, p)
    for (let i = 0; i < 5; i++) {
      const y = 1.51 + i * 0.441
      lit.box(x, y, wide / 2 + 0.422, wide * 0.98, 0.28, 0.02, gate >= 0 ? 0xffffff : color, p)
    }
    const point = (u: number, y: number, z: number) => local(p, x - sign * u, y, z)
    for (const face of [-1, 1]) {
      const z = face * (wide / 2 + 0.2)
      solid.quad(point(-wide, 3.58, z), point(0.44, 3.58, z),
        point(3.12, h + 0.05, z), point(2.57 - wide, h + 0.42, z), ink)
      const front = z + face * 0.027
      lit.quad(point(0.12, 3.58, front), point(0.41, 3.58, front),
        point(3.06, h, front), point(2.65, h, front), gate >= 0 ? 0xffffff : color)
    }
    solid.quad(point(0.44, 3.58, -wide / 2 - 0.2), point(0.44, 3.58, wide / 2 + 0.2),
      point(3.12, h + 0.05, wide / 2 + 0.2), point(3.12, h + 0.05, -wide / 2 - 0.2), 0x4a3c5f)
    lamps.quad(point(-1.7, 1.1, 1.04), point(1.7, 1.1, 1.04),
      point(1.7, 5.1, 1.04), point(-1.7, 5.1, 1.04), color)
  }
  if (gate >= 0) {
    solid.box(0, h + 0.87, 0, 15.2, 2.21, wide + 0.49, ink, p)
    lit.box(0, h - 0.22, 0, 13.7, 0.22, wide + 0.56, 0xffffff, p)
    lit.box(0, h + 1.98, 0, 15.2, 0.15, wide + 0.59, 0xffffff, p)
    if (finish) {
      for (let i = -16; i < 16; i++) {
        for (let j = 0; j < 3; j++) {
          solid.quad(local(p, i * 0.5, 0.042, j * 0.5), local(p, (i + 1) * 0.5, 0.042, j * 0.5),
            local(p, (i + 1) * 0.5, 0.042, j * 0.5 + 0.5), local(p, i * 0.5, 0.042, j * 0.5 + 0.5),
            (i + j) % 2 ? 0xffffff : ink)
        }
      }
    } else {
      lit.quad(local(p, -8, 0.045, 0), local(p, 8, 0.045, 0),
        local(p, 8, 0.045, 0.19), local(p, -8, 0.045, 0.19), 0xffffff)
    }
  } else {
    solid.box(0, h + 0.09, 0, 14.6, 0.64, 0.86, ink, p)
    for (const dir of [-1, 1]) {
      lit.box(dir * 3.24, h - 0.1, 0, 6.54, 0.19, 0.92, dir < 0 ? pink : cyan, p)
    }
    for (let i = -2; i <= 2; i++) solid.box(i * 0.54, h + 0.19, 0.46, 0.33, 0.15, 0.08, 0xfff4df, p)
  }
  return lit.mesh()
}

export class Circuit {
  readonly group = new Group()
  private sections: { center: number, group: Group }[] = []
  private lights: MeshBasicMaterial[] = []

  constructor(private track: Track) {
    const road = roadMap(), curb = shoulderMap(), stone = stoneMap()
    const glow = glowMap(), wash = washMap(), sign = bannerMap()
    const count = 26
    const len = track.length / count
    const half = track.spec.width / 2
    for (let j = 0; j < count; j++) {
      const start = j * len
      const tiles = 40
      const group = new Group()
      const asphalt = new Batch(), shoulder = new Batch(), rock = new Batch()
      const solid = new Batch(), lamps = new Batch(), light = new Batch(), signs = new Batch()
      for (let i = 0; i < tiles; i++) {
        const s = start + i / tiles * len
        const a = track.sample(s)
        const b = track.sample(s + len / tiles)
        stripe(asphalt, a, b, -half, half, 0, 0xffffff, i * 3 / tiles, (i + 1) * 3 / tiles)
        for (const side of [-1, 1]) {
          const d = side * half
          const tint = side < 0 ? pink : cyan
          stripe(shoulder, a, b, d - 0.8 * side, d, 0.018,
            side < 0 ? 0xff699a : 0x69faff, i * 0.25, (i + 1) * 0.25)
          stripe(light, a, b, d, d - 4.5 * side, 0.049, tint, i / 5, (i + 1) / 5)
          rail(solid, lamps, a, b, side, j * tiles + i, half)
          if (i % 6 === 2 && side * angle(track.sample(s + 20).yaw - a.yaw) < -0.143) {
            arrows(solid, a, side, half)
          }
        }
      }
      for (let i = 0; i < track.gates.length; i++) {
        const s = track.gates[i]
        if (s < start || s >= start + len) continue
        const p = track.sample(s)
        const gate = arch(p, solid, lamps, half, i)
        this.lights[i] = gate.material
        group.add(gate)
        banner(signs, p, i, 6.87, 7.31, 1.9, 0.735)
      }
      if (openSection((start + 58) / track.length) && track.gates.every(s => Math.abs(s - start - 58) > 34)) {
        const p = track.sample(start + 58)
        group.add(arch(p, solid, lamps, half))
      }
      outcrops(track, start, len, rock, solid, j)
      landmarks(track, solid, lamps, start, len)
      group.add(asphalt.mesh(road), shoulder.mesh(curb), solid.mesh(), rock.mesh(stone),
        lamps.mesh(glow, true), light.mesh(wash, true))
      if (signs.size) group.add(signs.mesh(sign))
      this.sections.push({ group, center: start + len / 2 })
      this.group.add(group)
    }
  }

  update(s: number, target: number, t: number) {
    const length = this.track.length
    for (const section of this.sections) {
      const gap = wrap(section.center - s + length / 2, length) - length / 2
      const extra = Math.abs(section.center / length - 0.229) < 0.02 ? 96 : 0
      section.group.visible = gap > -110 - extra && gap < 350 + extra
    }
    this.lights.forEach((m, i) => {
      if (i === target) m.color.set(0xffe75f).multiplyScalar(0.96 + 0.35 * Math.sin(t * 9))
      else m.color.set(i % 2 ? cyan : pink)
    })
  }
}
