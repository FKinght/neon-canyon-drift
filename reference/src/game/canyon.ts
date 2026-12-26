import { BackSide, Color, Mesh, MeshBasicMaterial, SphereGeometry } from 'three'
import type { Pose, Track } from '../sim/track.js'
import type { V } from './mesh.js'
import { baked, Batch, local } from './mesh.js'
import { random, skyMap } from './paint.js'

export function sky() {
  // Spherical coordinates in Three start at -X. Rotate the panorama so its
  // brightest opening sits just right of the entry straight.
  const geo = new SphereGeometry(480, 96, 48, 0, Math.PI * 2, Math.PI / 6, Math.PI * 2 / 3)
  const mesh = new Mesh(geo, baked(new MeshBasicMaterial({
    map: skyMap(), side: BackSide, depthWrite: false, fog: false,
  })))
  mesh.scale.x = -1
  mesh.renderOrder = 9
  return mesh
}

type Rng = () => number

function mesa(batch: Batch, p: Pose, radius: number, height: number, side: number, rand: Rng) {
  const count = 6 + Math.floor(rand() * 4)
  const phase = rand()
  const profile = [[-74, 1.12], [-1, 1.04], [0.26 * height, 0.9],
    [0.46 * height, 0.71], [0.71 * height, 0.66], [height - 1, 0.57], [height, 0.53]]
  const outline = Array.from({ length: count }, (_, i) => {
    const a = phase + i / count * Math.PI * 2
    return [Math.cos(a), Math.sin(a), radius * (0.86 + rand() * 0.14)]
  })
  const rings: V[][] = profile.map(([y, width], k) => outline.map(([x, z, r]) => {
    const scale = width + rand() * 0.052
    return local(p, x * r * scale + k * radius * side * 0.018, y + rand() * Math.min(1.75, radius / 9), z * r * scale)
  }))
  const base = new Color(side < 0 ? 0x27193e : 0x171b39)
  const violet = new Color(side < 0 ? 0xc34897 : 0x4956be)
  const orange = new Color(side < 0 ? 0xff7860 : 0xf35293)
  const bias = rand() * 0.2
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count
    const sun = Math.max(0, -Math.sin(phase + (i + 0.5) / count * Math.PI * 2))
    const factor = bias + (0.05 + rand() * 0.23) * sun * sun
    for (let k = 0; k < profile.length - 1; k++) {
      const a = rings[k], b = rings[k + 1]
      const rim = k === profile.length - 2
      const c = base.clone().lerp(violet, factor * (0.25 + k * 0.18))
        .lerp(orange, sun * sun * (rim ? 0.63 : 0.019 * k))
        .multiplyScalar(0.73 + rand() * 0.37)
      batch.quad(a[i], a[j], b[j], b[i], c, i * 0.6, profile[k][0] / 34,
        (i + 1) * 0.6, profile[k + 1][0] / 34, c.clone().multiplyScalar(1.18))
    }
    const top = rings[rings.length - 1]
    batch.tri(top[i], top[j], local(p, 0, height, 0), 0xe5688e)
  }
}

function relay(batch: Batch, p: Pose, side: number, height: number, rand: Rng) {
  const color = side < 0 ? 0xff438f : 0x53dbff
  const w = 2 + rand() * 5
  batch.box(0, height / 2 - 5, 0, w, height + 10, w, 0x241d44, p)
  batch.box(0, height - 0.75, 0, w + 0.1, 0.28, w + 0.1, color, p)
  batch.box(0, height + 2, 0, 0.22, 5, 0.22, 0x241d44, p)
  batch.box(0, height + 4.65, 0, 0.5, 0.56, 0.5, 0xff585f, p)
  for (let j = 0; j < 10; j++) {
    if (rand() < 0.32) continue
    const y = height - 2.3 - 1.15 * j
    const tint = j % 3 === 0 ? color : 0x765796
    batch.quad(local(p, -w / 3, y, w / 2 + 0.02), local(p, w / 3, y, w / 2 + 0.02),
      local(p, w / 3, y + 0.32, w / 2 + 0.02), local(p, -w / 3, y + 0.32, w / 2 + 0.02), tint)
  }
}

export function outcrops(track: Track, s0: number, length: number, stone: Batch, solid: Batch, index: number) {
  const rand = random(3379 + index * 547)
  for (const side of [-1, 1]) {
    const count = Math.ceil(length / 17)
    for (let i = 0; i < count; i++) {
      const s = s0 + i * length / count
      const viaduct = s > 0.18 * track.length && s < 0.28 * track.length
      const gap = viaduct || Math.sin(s / 106 + side) > 0.62
      const r = 9 + rand() * 11
      const dist = side * ((gap ? 29 : 13) + r + rand() * 7)
      const height = 6 + rand() * 29 * (s > 110 && s < 310 ? 0.48 : 1) + (gap ? 3 : 0)
      const p = track.sample(s, dist)
      mesa(stone, p, r, viaduct ? height * 0.54 : height, side, rand)
      if (i % 2 === 0 && !viaduct) {
        // Lower scree between the large columns and the guard rail.
        const size = 3 + rand() * 4
        mesa(stone, track.sample(s + 6, (12 + size) * side), size, 1 + rand() * 5, side, rand)
      }
      if (i === 2 || (gap && i === 0)) {
        const base = track.sample(s, (gap ? 27 : 39) * side)
        relay(solid, base, side, height + 5 + rand() * (s > 126 && s < 324 ? 4 : 18), rand)
      }
    }
  }
}
