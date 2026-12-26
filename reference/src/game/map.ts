import type { Race } from '../sim/race.js'
import type { Track } from '../sim/track.js'

const clear = '#10213d'
const white = '#f3f8ff'
const orange = '#ffe341'
const cyan = '#4bffef'

export class RouteMap {
  private g: CanvasRenderingContext2D
  private base = document.createElement('canvas')
  private x: number
  private y: number
  private scale: number
  private marks: number[][]
  private last = -1
  private lastReset = -1

  constructor(canvas: HTMLCanvasElement, private track: Track) {
    this.base.width = canvas.width = 480
    this.base.height = canvas.height = 480
    this.g = canvas.getContext('2d')!
    const points = Array.from({length: 480}, (_, i) => track.sample(i / 480 * track.length))
    const xs = points.map(p => p.x), ys = points.map(p => p.z)
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
    this.x = (minX + maxX) / 2
    this.y = (minY + maxY) / 2
    this.scale = 386 / Math.max(maxX - minX, maxY - minY)
    const g = this.base.getContext('2d')!
    const path = new Path2D()
    for (const p of points) {
      const [x, y] = this.toMap(p.x, p.z)
      path.lineTo(x, y)
    }
    path.closePath()
    g.shadowColor = '#05051d'
    g.shadowBlur = 12
    g.fillStyle = '#0b0a2580'
    g.fill(path)
    g.lineJoin = 'round'
    g.strokeStyle = clear
    g.lineWidth = 23
    g.stroke(path)
    g.shadowBlur = 0
    g.strokeStyle = white
    g.lineWidth = 9
    g.stroke(path)
    this.marks = track.gates.map(s => {
      const p = track.sample(s)
      return this.toMap(p.x, p.z)
    })
  }

  private toMap(x: number, y: number) {
    return [240 + (x - this.x) * this.scale, 240 + (y - this.y) * this.scale]
  }

  draw(race: Race) {
    const g = this.g
    const v = race.car
    if (race.ticks === this.last && race.resets === this.lastReset) return
    this.last = race.ticks
    this.lastReset = race.resets
    g.clearRect(0, 0, 480, 480)
    g.drawImage(this.base, 0, 0)
    g.strokeStyle = clear
    g.lineWidth = 5
    this.marks.forEach(([x, y], i) => {
      const target = i === race.next
      g.save()
      g.translate(x, y)
      g.rotate(Math.PI / 4)
      const a = target ? 15 : 9
      g.fillStyle = target ? orange : i === 0 ? '#ff398c' : white
      g.fillRect(-a, -a, 2 * a, 2 * a)
      g.strokeRect(-a, -a, 2 * a, 2 * a)
      if (target) {
        g.strokeStyle = orange
        g.lineWidth = 3
        const r = 24 + 3 * Math.sin(race.total * 7)
        g.strokeRect(-r, -r, r * 2, r * 2)
      }
      g.restore()
    })
    const ghost = race.ghost
    if (ghost) {
      const pt = this.track.sample(ghost[1], ghost[2])
      const [x,y] = this.toMap(pt.x, pt.z)
      g.beginPath()
      g.arc(x, y, 13, 0, Math.PI * 2)
      g.fillStyle = cyan
      g.fill()
      g.stroke()
    }
    const pos = this.track.sample(v.s, v.d)
    const [x, y] = this.toMap(pos.x, pos.z)
    g.save()
    g.translate(x, y)
    g.rotate(pos.yaw + v.heading + v.slip)
    g.beginPath()
    g.moveTo(0, -31)
    g.lineTo(21, 22)
    g.lineTo(0, 13)
    g.lineTo(-21, 22)
    g.closePath()
    g.fillStyle = orange
    g.lineJoin = 'round'
    g.stroke()
    g.fill()
    g.restore()
  }
}
