import type { Pose, Track } from '../sim/track.js'
import { Batch, local } from './mesh.js'

// Two towers and a suspended cable run over the high, open part of the canyon.
function bridge(track: Track, solid: Batch, lamps: Batch) {
  const start = track.length * 0.181
  const span = track.length * 0.096
  const height = (t: number) => 6 + 17.7 * (2 * t - 1) ** 2
  for (const side of [-1, 1]) {
    const x = 11.4 * side
    for (const t of [0, 1]) {
      const p = track.sample(start + t * span)
      solid.box(x, 1.4, 0, 2.25, 49, 3.23, 0x261b46, p)
      solid.box(x, 22.7, 0, 2.48, 1.7, 3.6, 0x673878, p)
      solid.box(x, 22.78, 0, 2.52, 0.44, 3.69, 0xff7e4b, p)
      solid.box(x, 26.7, 0, 0.16, 2.92, 0.16, 0xd17aa5, p)
      solid.box(x, 28.26, 0, 0.35, 0.36, 0.35, 0xff603b, p)
      for (let j = -1; j <= 1; j++) {
        solid.box(x + j * 0.55, 11.57, 1.63, 0.18, 17.75, 0.04, j ? 0xaa4879 : 0xff895c, p)
      }
      lamps.quad(local(p, x - 2.1, 1.5, 1.83), local(p, x + 2.1, 1.5, 1.83),
        local(p, x + 2.1, 21.7, 1.83), local(p, x - 2.1, 21.7, 1.83), 0xad3335)
    }
    for (let i = 0; i < 32; i++) {
      const a = track.sample(start + i / 32 * span)
      const b = track.sample(start + (i + 1) / 32 * span)
      const ha = height(i / 32), hb = height((i + 1) / 32)
      solid.quad(local(a, x, ha), local(b, x, hb), local(b, x, hb + 0.42), local(a, x, ha + 0.42), 0x29163e)
      solid.quad(local(a, x, ha + 0.42), local(b, x, hb + 0.42), local(b, x, hb + 0.6), local(a, x, ha + 0.6), 0xffb76a)
      solid.box(x, (ha - 0.1) / 2, 0, 0.12, ha + 0.21, 0.13, 0x341f51, a)
      if (i % 2 === 0) solid.box(x, ha - 0.84, 0, 0.23, 1.65, 0.24, 0xff996d, a)
      solid.quad(local(a, x, 1.2), local(b, x, 1.2), local(b, x, -1.7), local(a, x, -1.7), 0x1c1230)
    }
  }
}

// An open-ended, ribbed light tunnel just before the third checkpoint.
function gallery(track: Track, solid: Batch, lamps: Batch) {
  const start = 0.425 * track.length, length = 0.054 * track.length
  for (let i = 0; i < 24; i++) {
    const a = track.sample(start + i / 24 * length)
    const b = track.sample(start + (i + 1) / 24 * length)
    const color = i % 3 ? 0x4dbdff : 0xa370ff
    for (const side of [-1, 1]) {
      const strip = (x0: number, y0: number, x1: number, y1: number, c: number) => {
        solid.quad(local(a, x0 * side, y0), local(b, x0 * side, y0),
          local(b, x1 * side, y1), local(a, x1 * side, y1), c)
      }
      strip(10.4, -1, 10.4, 5.5, 0x161431)
      strip(10.4, 5.5, 7.3, 8.6, 0x252151)
      strip(7.3, 8.6, 0, 8.6, i % 2 ? 0x1e1a44 : 0x19163d)
      strip(10.34, 4.64, 10.34, 4.97, color)
      strip(9.11, 6.73, 8.65, 7.12, color)
      strip(6.9, 8.48, 6.45, 8.48, 0x6169c8)
      solid.box(10.08 * side, 3, 0, 0.43, 5.7, 0.55, 0x28204e, a)
      const point = (x: number, y: number, z: number) => local(a, x * side, y - a.pitch * z, z)
      solid.quad(point(10.4, 5, 0.41), point(10.4, 5.71, 0.41),
        point(7.26, 8.7, 0.41), point(6.6, 8.43, 0.41), 0x070e28)
      if (i % 2 === 0) {
        solid.quad(point(9.8, 5.49, 0.43), point(10.25, 5.62, 0.43),
          point(7.29, 8.48, 0.43), point(6.94, 8.39, 0.43), color)
        solid.box(4.28 * side, 8.31, 0, 5.87, 0.19, 0.46, color, a)
        lamps.quad(point(2.16, 0.034, 2.52), point(7.66, 0.034, 2.52),
          point(7.66, 0.034, -2.52), point(2.16, 0.034, -2.52), 0x27395d)
      }
    }
  }
}

function haloRing(solid: Batch, p: Pose, index: number) {
  const color = index % 2 === 0 ? 0xffaa44 : 0xff4796
  const count = 44
  const pt = (n: number, r: number, z: number) => {
    const a = Math.PI * (n / count * 1.17 - 0.085)
    return local(p, Math.cos(a) * r, 3.01 + Math.sin(a) * r, z)
  }
  for (let j = 0; j < count; j++) {
    solid.quad(pt(j, 11.1, 0.52), pt(j + 1, 11.1, 0.52), pt(j + 1, 12.2, 0.52),
      pt(j, 12.2, 0.52), 0x251537)
    solid.quad(pt(j, 11.1, 0.52), pt(j + 1, 11.1, 0.52), pt(j + 1, 11.1, -0.52),
      pt(j, 11.1, -0.52), 0x48224e)
    if (j % 4 !== 0) solid.quad(pt(j, 11.3, 0.55), pt(j + 1, 11.3, 0.55),
      pt(j + 1, 11.78, 0.55), pt(j, 11.78, 0.55), color)
    if (j % 2 === 0) solid.quad(pt(j, 12.2, 0.55), pt(j + 0.26, 12.2, 0.55),
      pt(j + 0.26, 12.76, 0.55), pt(j, 12.76, 0.55), 0xffdad0)
  }
}

export function landmarks(track: Track, solid: Batch, lamps: Batch, from: number, length: number) {
  const inside = (s: number) => s >= from && s < from + length
  if (inside(track.length * 0.229)) bridge(track, solid, lamps)
  if (inside(track.length * 0.452)) gallery(track, solid, lamps)
  for (let i = 0; i < 7; i++) {
    const s = track.length * (0.708 + i * 0.013)
    if (inside(s)) haloRing(solid, track.sample(s), i)
  }
}

export function openSection(f: number) {
  return !(f > 0.416 && f < 0.49 || f > 0.697 && f < 0.795)
}
