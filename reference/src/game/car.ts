import { AdditiveBlending, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Texture } from 'three'
import { baked, Batch } from './mesh.js'
import type { V } from './mesh.js'
import { glowMap, paint } from './paint.js'

const carbon = 0x10101f
const shadow = 0x080817
const sill = 0x28273a
const hot = 0xff4226
const paintLight = 0xff9b41
const red = 0xbd172e
const lamp = 0xff112d
const glass = 0x121427
const chrome = 0xabb4d3
const white = 0xfff6df

// Each station is [longitudinal z, body half-width, outer belt height, deck height].
const stations = [
  [-2.37, 0.72, 0.39, 0.44], [-2.16, 0.945, 0.56, 0.517],
  [-1.91, 1.016, 0.735, 0.605], [-1.48, 1.042, 0.831, 0.685],
  [-1.05, 1, 0.718, 0.72], [-0.81, 0.968, 0.684, 0.759],
  [0.14, 0.97, 0.69, 0.775], [0.68, 1.007, 0.742, 0.798],
  [1.02, 1.058, 0.834, 0.836], [1.45, 1.08, 0.925, 0.875],
  [1.92, 1.065, 0.891, 0.846], [2.27, 1.015, 0.825, 0.798],
  [2.378, 0.83, 0.77, 0.76],
]

function shell(b: Batch, side: number) {
  const p = (x: number, y: number, z: number): V => [x * side, y, z]
  const contours = stations.map(([z, w, h, deck]) => [
    p(w * 0.94, 0.155, z), p(w, 0.32, z), p(w, h * 0.84, z), p(w * 0.96, h, z),
    p(w * 0.84, h + 0.034, z), p(w * 0.74, deck, z), p(0.34, deck + 0.01, z), p(0, deck, z),
  ])
  const palette = [red, 0xe42920, hot, paintLight, 0xff601e, 0xff7021, 0xff5c18]
  for (let i = 1; i < contours.length; i++) {
    const a = contours[i - 1], c = contours[i]
    for (let j = 0; j < a.length - 1; j++) {
      const tint = new Color(palette[j]).multiplyScalar(0.88 + 0.19 * Math.cos(i * 1.32 + j * 0.06))
      b.quad(a[j], a[j + 1], c[j + 1], c[j], tint)
    }
    b.quad(a[0], p(0, 0.155, a[0][2]), p(0, 0.155, c[0][2]), c[0], shadow)
    if (i < 6 || i > 7) {
      // Narrow offset stripe runs over the bonnet and deck.
      const [z0, , , h0] = stations[i - 1], [z1, , , h1] = stations[i]
      b.quad(p(0.22, h0 + 0.012, z0), p(0.265, h0 + 0.013, z0),
        p(0.265, h1 + 0.013, z1), p(0.22, h1 + 0.012, z1), carbon)
    }
  }
  // Fascia, blade headlights, lower air dam and door cut lines.
  b.quad(p(0, 0.16, -2.371), p(0.72, 0.155, -2.371), p(0.7, 0.39, -2.371), p(0, 0.44, -2.371), hot)
  b.quad(p(0.45, 0.454, -2.389), p(0.729, 0.405, -2.39),
    p(0.975, 0.605, -2.013), p(0.793, 0.607, -2.07), carbon)
  b.quad(p(0.49, 0.455, -2.395), p(0.731, 0.428, -2.395),
    p(0.941, 0.582, -2.067), p(0.708, 0.528, -2.244), 0xcbfcff)
  b.quad(p(0, 0.218, -2.41), p(0.6, 0.184, -2.41), p(0.49, 0.325, -2.398),
    p(0, 0.34, -2.398), carbon)
  b.quad(p(1.015, 0.212, -1.02), p(1.037, 0.188, 0.98),
    p(1.042, 0.355, 0.99), p(0.994, 0.303, -0.94), carbon)
  b.quad(p(0.979, 0.399, -0.78), p(0.994, 0.32, 0.63),
    p(1.023, 0.45, 0.772), p(0.981, 0.429, -0.78), 0xff9452)
  b.quad(p(1.037, 0.365, 0.43), p(1.07, 0.362, 0.89),
    p(1.041, 0.722, 0.84), p(1.014, 0.62, 0.68), 0x390f24)
  b.tri(p(1.045, 0.361, 0.49), p(1.072, 0.36, 0.875), p(1.044, 0.676, 0.813), carbon)
  b.box(1.005 * side, 0.173, 0, 0.105, 0.118, 2.146, carbon)
  b.box(1.058 * side, 0.208, 0, 0.022, 0.032, 1.95, 0xff8026)
  b.box(0.994 * side, 0.64, 0.334, 0.021, 0.033, 0.18, carbon)
}

function cabin(b: Batch, side: number) {
  const p = (x: number, y: number, z: number): V => [x * side, y, z]
  const a = p(0.779, 0.763, -1.045), f = p(0.582, 1.231, -0.272)
  const c = p(0.614, 1.243, 0.413), d = p(0.806, 0.86, 1.419)
  const bottom = p(0.889, 0.707, 0.4)
  b.quad(p(0, 0.764, -1.123), a, f, p(0, 1.247, -0.306), glass, 0, 0, 1, 1, 0x8d5391)
  b.quad(p(0, 1.247, -0.306), f, c, p(0, 1.284, 0.427), hot, 0, 0, 1, 1, paintLight)
  b.quad(p(0, 1.284, 0.427), c, d, p(0, 0.871, 1.45), 0x513861, 0, 0, 1, 1, glass)
  b.quad(a, f, c, bottom, 0x1e1735, 0, 0, 1, 1, side < 0 ? 0x412041 : 0x12314c)
  b.tri(c, bottom, d, red)
  b.quad(p(0.719, 0.828, -0.923), p(0.615, 1.198, -0.26),
    p(0.645, 1.2, 0.304), p(0.887, 0.78, 0.409), 0x080b1d, 0, 0, 1, 1, 0x3a345d)
  b.quad(p(0.69, 0.766, -1.088), a, f, p(0.54, 1.252, -0.279), paintLight)
  b.quad(p(0.606, 1.246, -0.26), p(0.585, 1.269, -0.26),
    p(0.614, 1.266, 0.408), p(0.644, 1.22, 0.435), 0xffcb64)
  b.quad(p(0.572, 1.269, 0.396), p(0.649, 1.25, 0.385),
    p(0.857, 0.88, 1.526), p(0.689, 0.878, 1.459), hot, 0, 0, 1, 1, red)
  b.quad(p(0.65, 1.25, 0.39), p(0.889, 0.708, 0.431),
    p(0.951, 0.855, 1.321), p(0.843, 0.881, 1.528), 0xeb3423)
  b.quad(p(0.766, 0.755, -1.022), p(0.905, 0.7, 0.412),
    p(0.972, 0.601, 0.403), p(0.954, 0.63, -0.932), hot)
  // A-pillar mirrors.
  b.box(side * 0.905, 0.832, -0.582, 0.216, 0.046, 0.061, carbon)
  b.box(side * 1.027, 0.87, -0.608, 0.216, 0.108, 0.166, 0xff5724)
  b.box(side * 1.024, 0.864, -0.519, 0.198, 0.079, 0.018, glass)
  // Rear-window louvres and engine intake slats.
  if (side === 1) {
    for (let j = 0; j < 6; j++) {
      const f = j / 6
      b.box(0, 1.238 - 0.375 * f, 0.593 + f, 1.08 + f * 0.26, 0.037, 0.133, carbon)
      b.box(0, 1.258 - 0.375 * f, 0.645 + f, 1.08 + f * 0.26, 0.01, 0.017, 0x984556)
    }
  }
  b.quad(p(0.306, 0.891, 1.51), p(0.726, 0.884, 1.51),
    p(0.68, 0.833, 2.131), p(0.306, 0.845, 2.098), carbon)
  for (let j = 0; j < 5; j++) {
    b.box(side * 0.503, 0.889 - 0.01 * j, 1.58 + j * 0.109, 0.358, 0.027, 0.068, sill)
  }
}

function wheel() {
  const b = new Batch()
  const circle = (x: number, r: number, a: number): V => [x, r * Math.sin(a), r * Math.cos(a)]
  const n = 32
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, t = (i + 1) * Math.PI * 2 / n
    const light = (col: number) => new Color(col).multiplyScalar(0.87 + 0.32 * Math.sin(a))
    const band = (x0: number, r0: number, x1: number, r1: number, tint: number) => {
      b.quad(circle(x0, r0, a), circle(x0, r0, t), circle(x1, r1, t), circle(x1, r1, a), light(tint))
    }
    band(-0.28, 0.384, -0.018, 0.384, i % 2 ? 0x141221 : 0x191628)
    band(-0.018, 0.384, 0.008, 0.34, 0x222034)
    band(0.008, 0.34, 0.008, 0.279, shadow)
    band(0.008, 0.279, 0.011, 0.262, chrome)
    band(0.011, 0.262, 0.011, 0.01, carbon)
    band(0.029, 0.075, 0.029, 0.002, 0xff5e24)
    if (i % 4 === 0) {
      b.quad(circle(0.013, 0.26, a), circle(0.013, 0.26, t - 0.074),
        circle(0.022, 0.06, t + 0.37), circle(0.022, 0.06, a), light(0x615d70))
    }
  }
  return b.geometry()
}

function fender(b: Batch, z: number, side: number) {
  const arc = (x: number, a: number, r: number): V => [x * side, 0.385 + Math.sin(a) * r, z + Math.cos(a) * r]
  const x = z > 0 ? 1.084 : 1.05
  for (let j = 0; j < 16; j++) {
    const a = -0.46 + j * 0.255, t = a + 0.255
    b.quad(arc(x, a, 0.38), arc(x, t, 0.38), arc(x, t, 0.426), arc(x, a, 0.426), carbon)
    b.quad(arc(x, a, 0.426), arc(x, t, 0.426), arc(x - 0.115, t, 0.484),
      arc(x - 0.115, a, 0.484), j < 7 ? red : hot)
  }
}

function tail(b: Batch, lights: Batch, side: number) {
  const p = (x: number, y: number, z = 2.39): V => [x * side, y, z]
  b.quad(p(0, 0.155), p(0.86, 0.155), p(0.864, 0.769), p(0, 0.774), red)
  b.quad(p(0.78, 0.16), p(1.006, 0.23, 2.31), p(1.013, 0.761, 2.281), p(0.783, 0.777), hot)
  b.quad(p(0.918, 0.159, 2.34), p(1.003, 0.179, 2.165), p(1.013, 0.794, 2.24),
    p(0.947, 0.781, 2.342), 0xf53126)
  b.quad(p(0, 0.471, 2.396), p(0.84, 0.471, 2.396),
    p(0.971, 0.727, 2.389), p(0, 0.759, 2.397), shadow)
  b.quad(p(0.838, 0.475, 2.4), p(1.032, 0.515, 2.315),
    p(1.032, 0.754, 2.315), p(0.969, 0.754, 2.399), shadow)
  b.quad(p(0.838, 0.475, 2.401), p(1.032, 0.515, 2.315),
    p(1.022, 0.25, 2.333), p(0.841, 0.337, 2.409), red)
  b.quad(p(1.032, 0.515, 2.315), p(1.05, 0.464, 2.113),
    p(1.013, 0.205, 2.174), p(1.022, 0.25, 2.333), hot)
  b.quad(p(1.032, 0.515, 2.315), p(1.05, 0.584, 2.113),
    p(1.054, 0.744, 2.113), p(1.032, 0.754, 2.315), carbon)
  b.quad(p(0, 0.754, 2.398), p(0.921, 0.745, 2.397),
    p(0.888, 0.817, 2.268), p(0, 0.814, 2.333), hot)
  b.quad(p(0, 0.47, 2.403), p(0.825, 0.47, 2.399),
    p(0.88, 0.504, 2.398), p(0, 0.522, 2.41), hot)
  // Paired lightning signatures, dark rear grille and brake bar.
  for (const [i, col] of [lamp, 0xffadb0].entries()) {
    const z = 2.413 + i * 0.002, t = 0.053 - i * 0.037
    lights.quad(p(0.178, 0.675, z), p(0.941, 0.688, z),
      p(0.92, 0.688 + t, z), p(0.215, 0.675 + t, z), col)
    lights.quad(p(0.926 - t, 0.69, z), p(0.936, 0.69, z),
      p(0.818, 0.55, z), p(0.801 - t, 0.55, z), col)
    lights.quad(p(0.599, 0.546, z), p(0.818, 0.546, z),
      p(0.825, 0.547 + t, z), p(0.677, 0.547 + t, z), col)
  }
  lights.quad(p(0.93, 0.687, 2.416), p(1.048, 0.655, 2.329),
    p(1.048, 0.71, 2.329), p(0.923, 0.741, 2.416), lamp)
  lights.quad(p(1.048, 0.655, 2.329), p(1.063, 0.645, 2.133),
    p(1.063, 0.681, 2.133), p(1.048, 0.71, 2.329), lamp)
  for (let i = 0; i < 8; i++) {
    const x = 0.205 + i * 0.048
    b.quad(p(x, 0.56, 2.402), p(x + 0.022, 0.56, 2.402),
      p(x + 0.069, 0.635, 2.402), p(x + 0.047, 0.635, 2.402), 0x372438)
  }
  b.quad(p(0, 0.146, 2.417), p(1.016, 0.128, 2.35), p(0.931, 0.369, 2.385),
    p(0, 0.447, 2.418), carbon)
  b.quad(p(0, 0.169, 2.42), p(0.823, 0.126, 2.422), p(0.737, 0.244, 2.415),
    p(0, 0.302, 2.425), 0x272538)
  for (let i = 0; i < 3; i++) b.box(side * (0.119 + 0.14 * i), 0.171, 2.39, 0.024, 0.19, 0.211, shadow)
  b.quad(p(0.736, 0.117, 2.456), p(0.969, 0.144, 2.436),
    p(0.964, 0.338, 2.422), p(0.881, 0.338, 2.433), shadow)
  b.quad(p(0.969, 0.144, 2.436), p(1.032, 0.167, 2.278),
    p(1.026, 0.315, 2.358), p(0.964, 0.338, 2.422), carbon)
  b.quad(p(0.881, 0.338, 2.433), p(0.964, 0.338, 2.422),
    p(1.026, 0.315, 2.358), p(0.873, 0.358, 2.373), red)
  b.quad(p(0.824, 0.166, 2.481), p(0.956, 0.181, 2.449),
    p(0.961, 0.214, 2.448), p(0.814, 0.194, 2.485), hot)
  // Tapered alloy exhaust bezels.
  for (let i = 0; i < 2; i++) {
    const z = 2.442 + i * 0.003, q = i * 0.029
    b.quad(p(0.47 + q, 0.207 + q, z), p(0.748 - q, 0.207 + q, z),
      p(0.836 - q * 1.8, 0.375 - q, z), p(0.526 + q * 0.5, 0.375 - q, z), i ? shadow : chrome)
  }
  // Floating foil and end plates.
  b.quad(p(0.62, 0.819, 1.88), p(0.62, 0.817, 2.148),
    p(0.62, 1.068, 2.232), p(0.62, 1.074, 2.119), carbon)
  b.box(side * 0.633, 0.957, 2.126, 0.041, 0.24, 0.106, carbon)
  b.quad(p(0, 1.096, 2.028), p(1.044, 1.097, 1.974), p(1.044, 1.127, 2.207),
    p(0, 1.137, 2.308), sill)
  b.quad(p(0, 1.088, 2.307), p(1.042, 1.077, 2.203),
    p(1.044, 1.127, 2.207), p(0, 1.137, 2.308), carbon)
  b.quad(p(1.044, 1.046, 1.873), p(1.044, 1.037, 2.273),
    p(1.044, 1.2, 2.271), p(1.044, 1.132, 1.91), hot)
  b.box(side * 1.036, 1.119, 2.248, 0.037, 0.164, 0.044, hot)
}

function plateMap() {
  return paint(256, 84, g => {
    g.fillStyle = '#e1e3fc'
    g.fillRect(0, 0, 256, 84)
    g.fillStyle = '#151326'
    g.fillRect(5, 5, 246, 74)
    g.font = 'italic 900 55px Arial, sans-serif'
    g.textAlign = 'center'
    g.fillStyle = '#fff5ec'
    g.fillText('NCD  07', 126, 63)
  })
}

export function glowPlane(map: Texture, color: number, w: number, h: number) {
  const mat = new MeshBasicMaterial({
    color, map, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false,
  })
  mat.forceSinglePass = true
  return new Mesh(new PlaneGeometry(w, h), baked(mat))
}

export function buildCar() {
  const group = new Group()
  const body = new Batch(), lamps = new Batch()
  const tire = wheel()
  const wheels: Mesh[] = []
  const fx = new Group()
  const tailLights: ReturnType<typeof glowPlane>[] = []
  const glow = glowMap()
  const flame = paint(256, 128, g => {
    for (let i = 0; i < 200; i++) {
      const x = i / 200
      g.fillStyle = 'rgba(' + (240 * x) + ', ' + (90 + 165 * x) + ', 255, 0.045)'
      g.beginPath()
      g.moveTo(0, 64 * x)
      g.quadraticCurveTo(106 * (1 - x), 12 + x * 52, 254 - x * 163, 64)
      g.quadraticCurveTo(106 * (1 - x), 116 - x * 52, 0, 128 - 64 * x)
      g.fill()
    }
  })
  for (const side of [-1, 1]) {
    shell(body, side)
    cabin(body, side)
    tail(body, lamps, side)
    for (const z of [-1.486, 1.491]) {
      fender(body, z, side)
      const mesh = new Mesh(tire, baked(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))
      mesh.scale.x = side
      mesh.position.set(side * (z > 0 ? 1.077 : 1.048), 0.385, z)
      group.add(mesh)
      wheels.push(mesh)
    }
    const lens = glowPlane(glow, 0xff123b, 1.45, 0.6)
    lens.position.set(side * 0.6, 0.658, 2.466)
    group.add(lens)
    tailLights.push(lens)
    for (const tilt of [0, Math.PI / 2]) {
      const plume = glowPlane(flame, 0xd8ffff, 2.7, 0.35)
      plume.rotation.order = 'ZYX'
      plume.rotation.y = -Math.PI / 2
      plume.rotation.z = tilt
      plume.position.set(side * 0.646, 0.291, 1.35)
      fx.add(plume)
    }
    const fire = glowPlane(glow, 0x28cfff, 1.47, 1.29)
    fire.position.set(side * 0.646, 0.31, 0.17)
    fx.add(fire)
  }
  fx.position.z = 2.451
  group.add(fx)
  body.box(0, 1.11, 2.312, 0.56, 0.021, 0.01, lamp)
  body.tri([-0.093, 0.692, 2.422], [0.093, 0.692, 2.422], [0, 0.588, 2.422], white)
  body.tri([-0.052, 0.68, 2.424], [0.052, 0.68, 2.424], [0, 0.622, 2.424], hot)
  const plate = new Mesh(new PlaneGeometry(0.465, 0.159), baked(new MeshBasicMaterial({ map: plateMap() })))
  plate.position.set(0, 0.409, 2.447)
  const chassis = body.mesh(), lighting = lamps.mesh()
  group.add(chassis, lighting, plate)

  const ghost = new Group()
  const ghostMat = baked(new MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.31, depthWrite: false,
  }))
  // A depth pre-pass hides internal panels without accumulating alpha at every seam.
  const depth = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide, transparent: true })
  for (const mesh of [chassis, lighting, ...wheels]) {
    const mask = new Mesh(mesh.geometry, depth)
    mask.position.copy(mesh.position)
    mask.scale.copy(mesh.scale)
    mask.renderOrder = 1
    const copy = mesh.geometry.clone()
    const colors = copy.getAttribute('color')
    const accent = new Color(0x84ffeb)
    for (let i = 0; i < colors.count; i++) {
      const highlight = mesh === lighting ? 1 : Math.min(1, colors.getX(i) * 0.62 + colors.getY(i) * 0.59 + colors.getZ(i))
      const shade = new Color(0x175170).lerp(accent, highlight)
      colors.setXYZ(i, shade.r, shade.g, shade.b)
    }
    const tint = new Mesh(copy, ghostMat)
    tint.position.copy(mesh.position)
    tint.scale.copy(mesh.scale)
    tint.renderOrder = 2
    ghost.add(mask, tint)
  }
  ghostMat.side = DoubleSide
  ghostMat.forceSinglePass = depth.forceSinglePass = true

  return {
    group, ghost, ghostMat,
    update(speed: number, steering: number, boost: boolean, brake: boolean, t: number, dt: number) {
      fx.visible = boost
      fx.scale.z = 0.78 + 0.18 * Math.sin(t * 55)
      for (const wheel of wheels) {
        wheel.rotation.order = 'YXZ'
        wheel.rotation.x -= speed * dt / 0.384
        if (wheel.position.z < 0) wheel.rotation.y = -steering * 0.33
      }
      for (const lens of tailLights) lens.material.opacity = brake ? 1 : 0.53
      lighting.material.color.setScalar(brake ? 1.5 : 1)
    },
  }
}
