import {
  FogExp2, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from 'three'
import { clamp, mix, wrap } from '../sim/track.js'
import { spawn } from '../sim/vehicle.js'
import type { Race } from '../sim/race.js'
import { Circuit } from './circuit.js'
import { sky } from './canyon.js'
import { buildCar, glowPlane } from './car.js'
import { glowMap, paint } from './paint.js'
import { Effects } from './effects.js'
import { baked } from './mesh.js'

export class View {
  private renderer: WebGLRenderer
  private camera = new PerspectiveCamera(55, 1, 0.09, 540)
  private scene = new Scene()
  private car = buildCar()
  private circuit: Circuit
  private dome = sky()
  private shadow: Mesh
  private glow = glowPlane(glowMap(), 0xe42e4a, 4.6, 3.5)
  private follow = 0
  private lastReset = -1
  private menuTime = 0
  private lastMenu = true
  private height = 0
  private roll = 0
  private cameraOffset = 0
  private cameraHeight = 0
  private frames = 0
  private previous = spawn()
  private cost = 0
  private reduced = false
  high = false
  readonly effects = new Effects()

  constructor(canvas: HTMLCanvasElement, private race: Race) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x19132f)
    this.scene.fog = new FogExp2(0x814778, 0.0069)
    this.circuit = new Circuit(race.track)
    const ao = paint(128, 256, g => {
      g.filter = 'blur(7px)'
      g.fillStyle = '#070415'
      g.fillRect(17, 17, 94, 222)
    })
    this.shadow = new Mesh(new PlaneGeometry(2.94, 5.91),
      baked(new MeshBasicMaterial({ map: ao, transparent: true, opacity: 0.94, depthWrite: false })))
    this.shadow.rotation.x = this.glow.rotation.x = -Math.PI / 2
    this.shadow.position.y = 0.066
    this.glow.position.set(0, 0.084, 2.34)
    this.car.group.add(this.shadow, this.glow)
    this.scene.add(this.dome, this.circuit.group, this.car.group, this.car.ghost, this.effects.group)
    this.resize()
  }

  resize() {
    const w = innerWidth, h = Math.max(1, innerHeight)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const limit = this.high || !this.reduced ? 2457600 : 518400
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(limit / (w * h))))
    this.renderer.setSize(w, h, false)
  }

  beforeStep() {
    Object.assign(this.previous, this.race.car)
  }

  render(dt: number, brake: boolean, alpha: number) {
    const { race, camera, car } = this
    const { track } = race
    const menu = race.phase === 'menu'
    const snap = race.resets !== this.lastReset || menu !== this.lastMenu
    if (snap) this.effects.clear()
    // The renderer may run at e.g. 144 Hz. Only interpolate poses between
    // consecutive fixed steps. Never blend across a reset, pause or restart.
    if (snap || race.phase !== 'racing') this.beforeStep()
    const v = { ...race.car }
    for (const key of ['s', 'd', 'heading', 'slip', 'steer'] as const) {
      v[key] = mix(this.previous[key], v[key], alpha)
    }
    this.lastReset = race.resets
    this.lastMenu = menu
    if (menu) this.menuTime += dt
    if (!this.high && !this.reduced && !menu && dt > 0) {
      this.cost = dt > 0.044 ? this.cost + 1 : Math.max(0, this.cost - 1)
      if (this.cost > 12) {
        this.reduced = true
        this.resize()
      }
    }
    const t = menu ? this.menuTime : race.total
    const s = menu ? 7.2 : v.s
    const p = track.sample(s, v.d)
    const r = clamp(v.speed / race.spec.maxSpeed, 0, 1)
    const impact = v.impact
    const shake = impact * Math.sin(t * 83)
    const yaw = menu ? 0.67 + Math.sin(t * 0.32) * 0.045 : v.heading + v.slip
    const lerp = (start: number, end: number, rate: number) => snap ?
      end : start + (end - start) * (1 - Math.exp(-rate * dt))
    const narrow = camera.aspect < 1.2
    car.group.position.set(p.x, p.y + 0.033, p.z)
    car.group.rotation.set(p.pitch, -p.yaw - yaw, menu ? 0 : -v.steer * r * 0.026, 'YXZ')
    car.update(v.speed, v.steer, v.boosting, brake, t, dt)
    this.glow.material.opacity = v.boosting ? 1 : brake ? 0.8 : 0.44
    this.glow.material.color.set(v.boosting ? 0x17cfff : 0xff1849)

    if (menu) {
      const aspect = camera.aspect
      const z = narrow ? Math.max(7.1, 2.44 + 3.46 / aspect) : 6.56 + Math.max(0, 1.7 - aspect) * 1.75
      camera.position.set(p.x, p.y + 1.62, p.z + z)
      camera.fov = narrow ? 60 : 43
      camera.rotation.set(narrow ? 0.056 : -0.042, narrow ? 0.027 : 0.129 * aspect, 0, 'YXZ')
      this.cameraHeight = 1.63
      this.cameraOffset = 0
    } else {
      // Restrict the camera to the road cross section, even after a spin or reset.
      const skid = v.slip + v.heading * 0.41
      this.follow = lerp(this.follow, v.d * 0.94 - skid * 2.32, 9.6)
      const offset = clamp(this.follow + shake * 0.061, -6.91, 6.91)
      const extra = Math.max(0, 0.61 / camera.aspect - 0.61) * 1.2
      const base = track.sample(s - 6.54 - r * 0.29 - extra, offset)
      this.height = lerp(this.height, 2.19 + 0.29 * r - Math.abs(skid) * 0.17, 7)
      this.cameraHeight = clamp(this.height + shake * 0.051, 1.88, 2.67)
      this.cameraOffset = offset
      camera.position.set(base.x, base.y + this.cameraHeight, base.z)
      const ahead = track.sample(s + 10 + 3 * r, v.d * 0.92 + skid * 0.96)
      const aim = new Vector3(ahead.x, ahead.y + 0.31, ahead.z)
      camera.lookAt(aim)
      this.roll = lerp(this.roll, -skid * 0.064 - v.steer * r * 0.014, 6.8)
      camera.rotateZ(this.roll + shake * 0.008)
      camera.fov = lerp(camera.fov, (narrow ? 73 : 54) + r * 6.6 + (v.boosting ? 8.7 : 0), 6)
    }
    camera.updateProjectionMatrix()
    this.dome.position.copy(camera.position)
    this.circuit.update(s, race.next, t)

    const ghost = race.ghost
    car.ghost.visible = false
    if (ghost && !menu && race.phase !== 'finished') {
      const delta = wrap(ghost[1] - v.s + track.length / 2, track.length) - track.length / 2
      const dist = Math.hypot(delta, v.d - ghost[2])
      if (dist > 1.32 && delta > -8 && delta < 155) {
        const point = track.sample(ghost[1], ghost[2])
        car.ghost.visible = true
        car.ghost.position.set(point.x, point.y + 0.047, point.z)
        car.ghost.rotation.set(point.pitch, -point.yaw - ghost[3], 0, 'YXZ')
        car.ghostMat.opacity = clamp((dist - 1.32) * 0.16, 0, 0.54)
      }
    }
    this.renderer.render(this.scene, camera)
    this.frames++
  }

  diagnostics() {
    const info = this.renderer.info.render
    return {
      fov: this.camera.fov, cameraOffset: this.cameraOffset, cameraHeight: this.cameraHeight,
      ghostVisible: this.car.ghost.visible, pixelRatio: this.renderer.getPixelRatio(),
      frames: this.frames, drawCalls: info.calls, triangles: info.triangles,
    }
  }
}
