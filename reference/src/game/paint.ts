import { CanvasTexture, ClampToEdgeWrapping, RepeatWrapping, SRGBColorSpace } from 'three'

type Brush = CanvasRenderingContext2D
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(w: number, h: number, draw: (g: Brush) => void, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  if (repeat) tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 1
  return tex
}

export function grad(g: Brush, coords: [number, number, number, number], colors: string[]) {
  const gradient = g.createLinearGradient(...coords)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}

function halo(g: Brush, x: number, y: number, r: number, center: string, middle: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, center)
  light.addColorStop(0.43, middle)
  light.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = light
  g.fillRect(x - r, y - r, r * 2, r * 2)
}

export function glowMap() {
  return paint(128, 128, g => halo(g, 64, 64, 64, '#ffffffff', '#ffffff4d'))
}

export function washMap() {
  const texture = paint(256, 512, g => {
    const rand = random(938)
    g.fillStyle = grad(g, [0, 0, 256, 0], ['#ffffffb5', '#ffffff51', '#ffffff1e', '#ffffff0d', '#ffffff00'])
    g.fillRect(0, 0, 256, 512)
    g.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 2000; i++) {
      g.fillStyle = rand() > 0.5 ? '#17092544' : '#18132b19'
      g.fillRect(rand() * 256, rand() * 512, rand() * 19, rand() * 4)
    }
  }, true)
  texture.wrapS = ClampToEdgeWrapping
  return texture
}

export function bannerMap() {
  return paint(1024, 1024, g => {
    g.fillStyle = '#130e29'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 8; i++) {
      g.save()
      g.translate(0, i * 128)
      const c = i % 2 ? '#fa3887' : '#2df9ff'
      if (i === 0) {
        for (const start of [0, 800]) {
          g.fillStyle = '#ffffff'
          for (let x = 0; x < 7; x++) {
            for (let y = x % 2; y < 4; y += 2) g.fillRect(start + 32 * x, y * 32, 32, 32)
          }
        }
      } else {
        g.fillStyle = c
        for (let j = 0; j < 7; j++) {
          const x = 24 + 140 * j
          if (i < 7 && j > 1 && j < 5) continue
          g.save()
          if (j >= 5) {
            g.translate(2 * x + 117, 0)
            g.scale(-1, 1)
          }
          g.beginPath()
          g.moveTo(x, 12)
          g.lineTo(x + 64, 12)
          g.lineTo(x + 117, 64)
          g.lineTo(x + 64, 116)
          g.lineTo(x, 116)
          g.lineTo(x + 53, 64)
          g.fill()
          g.restore()
        }
      }
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = 'italic 1000 86px Arial, sans-serif'
      g.fillStyle = '#fffcfa'
      const label = i === 0 ? 'START  /  FINISH' : i === 6 ? 'N C D' : 'C P   0' + i
      if (i < 7) g.fillText(label, 509, 70, i ? 400 : 506)
      g.restore()
    }
  })
}

function grain(g: Brush, strength: number, rand: () => number) {
  const data = g.getImageData(0, 0, g.canvas.width, g.canvas.height)
  const colors = data.data
  for (let k = 0; k < colors.length; k += 4) {
    const offset = (rand() + rand() - 1) * strength
    for (let i = 0; i < 3; i++) colors[k + i] += offset
  }
  g.putImageData(data, 0, 0)
}

// Equirectangular sky band, 360 degrees wide by 120 degrees high.
export function skyMap() {
  const rand = random(5271)
  return paint(4096, 1366, g => {
    g.scale(2 / 3, 2 / 3)
    const w = 6144
    const x = w * 0.749, y = 853
    const dusk = g.createLinearGradient(0, 0, 0, 1120)
    ;[[0, '#010418'], [0.43, '#080b24'], [0.66, '#201952'], [0.80, '#74267b'],
      [0.89, '#ff687e'], [0.94, '#ffae77'], [1, '#302158']].forEach(([s, c]) => dusk.addColorStop(+s, String(c)))
    g.fillStyle = dusk
    g.fillRect(0, 0, w, 2048)
    g.globalCompositeOperation = 'lighter'
    // Broken wisps along two tilted arcs of nebula.
    for (let i = 0; i < 740; i++) {
      const u = rand() * w
      const v = 510 + 200 * Math.sin(u * Math.PI * 4 / w) + (rand() - rand()) * 120
      halo(g, u, v, rand() * 92 + 8, '#684eff12', '#582bb609')
    }
    for (let i = 0; i < 5900; i++) {
      const u = rand() * w, v = 80 + rand() * 850, size = 0.28 + Math.pow(rand(), 7) * 1.48
      g.globalAlpha = (0.25 + rand() * 0.72) * Math.min(1, (950 - v) / 200)
      g.fillStyle = i % 3 ? '#d2eaff' : '#ffd6fa'
      g.beginPath()
      g.arc(u, v, size, 0, Math.PI * 2)
      g.fill()
      if (size > 1.55) {
        halo(g, u, v, 11, '#a5bbffbb', '#608eff33')
        g.fillRect(u - 0.45, v - 5, 0.9, 10)
        g.fillRect(u - 5, v - 0.45, 10, 0.9)
      }
    }
    g.globalAlpha = 1
    halo(g, x, y, 635, '#ff7234ce', '#ff391e62')
    halo(g, x, y, 230, '#fff7aaf0', '#ff6b1070')
    g.globalCompositeOperation = 'source-over'
    const radius = 113
    g.save()
    g.beginPath()
    g.arc(x, y, radius, 0, Math.PI * 2)
    g.clip()
    g.fillStyle = grad(g, [x, y - radius, x, y + radius], ['#fffbc5', '#ffda62', '#ff8661', '#ff3f79'])
    g.fillRect(x - radius, y - radius, 2 * radius, radius * 0.84)
    for (let i = 0; i < 9; i++) {
      g.fillRect(x - radius, y - radius * 0.16 + 16 * i + 2 + i * 0.95, 2 * radius, 14 - i * 0.98)
    }
    g.restore()
    for (let i = 0; i < 340; i++) {
      const cx = rand() * w, cy = 750 + rand() * 258, length = 5 + rand() * 180
      if (Math.abs(cx - x) < 280 && cy < y + 40) continue
      g.fillStyle = rand() < 0.5 ? '#ffb5ba38' : '#6d30812a'
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(cx + length, cy + 2)
      g.lineTo(cx + length * 0.3, cy + 1 + rand() * 4)
      g.fill()
    }
    for (let j = 0; j < 4; j++) {
      const height = 905 + j * 42
      const silhouette = ['#b14b83', '#833671', '#592862', '#351e51'][j]
      g.fillStyle = silhouette
      g.beginPath()
      g.moveTo(0, 1500)
      for (let i = 0; i <= w + 60;) {
        const h = height + rand() * 62 + Math.sin(i * 0.013) * 24 + (Math.abs(x - i) < 160 ? 36 : 0)
        const size = 12 + rand() * 68
        g.lineTo(i, h + size * 0.62)
        g.lineTo(i + size * 0.26, h)
        g.lineTo(i + size * 0.72, h + rand() * 5)
        g.lineTo(i + size * 0.86, h + size * 0.45)
        i += size
      }
      g.lineTo(w + 100, 1600)
      g.fill()
    }
    g.fillStyle = '#351e51'
    g.fillRect(0, 1150, w, 1050)
  })
}

export function roadMap() {
  const rand = random(415)
  return paint(1024, 2048, g => {
    g.fillStyle = grad(g, [0, 0, 1024, 0], ['#582258', '#2c2244', '#292841', '#322944',
      '#332842', '#29253d', '#242340', '#19395a', '#124264'])
    g.fillRect(0, 0, 1024, 2048)
    // Sealed asphalt joints, rubber trails and broken specular streaks.
    for (let i = 0; i < 4700; i++) {
      const x = rand() * 1024
      g.fillStyle = rand() < 0.6 ? '#090e2419' : '#bcadff0d'
      g.fillRect(x, rand() * 2048, 0.4 + rand() * 2.8, rand() * 155)
    }
    for (const x of [132, 229, 452, 572, 792, 887]) {
      const mark = grad(g, [x - 54, 0, x + 54, 0], ['#070e2000', '#070a1e62', '#070e2000'])
      g.fillStyle = mark
      g.fillRect(x - 54, 0, 108, 2048)
    }
    for (let i = 0; i < 650; i++) {
      const x = rand() * 1024, y = rand() * 2048
      g.fillStyle = rand() > 0.5 ? '#edf1ff18' : '#0907205e'
      g.fillRect(x, y, 1 + rand() * 26, 0.4 + rand() * 1.1)
    }
    for (const x of [64, 960]) {
      g.fillStyle = '#eff3ff'
      g.fillRect(x - 5, 0, 10, 2048)
      g.fillStyle = '#090a22'
      g.fillRect(x + (x > 512 ? 17 : -20), 0, 3, 2048)
    }
    for (const x of [344, 680]) {
      g.fillStyle = '#e2dfffbc'
      for (let i = 0; i < 4; i++) g.fillRect(x - 5, 512 * i + 90, 10, 194)
    }
    for (let i = 0; i < 19; i++) {
      g.strokeStyle = '#0d0a2494'
      g.lineWidth = 0.85 + rand() * 2
      g.beginPath()
      let x = rand() * 1024, y = rand() * 2048
      g.moveTo(x, y)
      for (let j = 0; j < 9; j++) g.lineTo(x += rand() * 26 - 9, y += rand() * 18)
      g.stroke()
    }
    grain(g, 25, rand)
  }, true)
}

export function shoulderMap() {
  return paint(128, 512, g => {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#3e3857' : '#fff6ff'
      g.fillRect(0, i * 128, 128, 125)
      g.fillStyle = '#282337'
      g.fillRect(0, i * 128 + 125, 128, 3)
    }
    g.fillStyle = '#2e285f4c'
    for (let j = 0; j < 8; j++) g.fillRect(0, j * 64, 128, 7)
    grain(g, 18, random(62))
  }, true)
}

export function stoneMap() {
  const rand = random(744)
  return paint(512, 1024, g => {
    g.fillStyle = '#cebbdd'
    g.fillRect(0, 0, 512, 1024)
    for (let y = 0; y < 1040;) {
      const h = rand() * 52 + 4
      g.fillStyle = ['#ffffff42', '#36203c28', '#f1879131', '#180f2935'][Math.floor(rand() * 4)]
      g.beginPath()
      g.moveTo(0, y)
      for (let i = 0; i <= 8; i++) g.lineTo(i * 64, y + h + rand() * 6)
      g.lineTo(520, y - 1)
      g.fill()
      y += h
    }
    for (let j = 0; j < 560; j++) {
      g.fillStyle = j % 4 ? '#24133814' : '#fffaff26'
      g.fillRect(rand() * 512, rand() * 1024, rand() * 158, 1 + rand() * 3)
    }
    grain(g, 12, rand)
  }, true)
}
