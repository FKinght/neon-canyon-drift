import trackSpec from '../assets/track-canyon.json'
import vehicleSpec from '../assets/vehicle-spec.json'
import { Track } from './sim/track.js'
import { Race } from './sim/race.js'
import { DT } from './sim/vehicle.js'
import { readRecords, saveRecords } from './game/storage.js'
import { Hud } from './game/hud.js'
import { Sound } from './game/sound.js'
import './game/style.css'
import { View } from './game/view.js'

const race = new Race(new Track(trackSpec), vehicleSpec, readRecords())
const view = new View(document.getElementById('race') as HTMLCanvasElement, race)
const hud = new Hud(race)
const sound = new Sound()
const down = new Set<string>()
const controls = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft',
  'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyR', 'KeyM', 'KeyQ', 'Escape', 'Enter'])
let time = performance.now()
let accumulator = 0
let dirty = true
let lastLap = race.best
let lastTotal = race.records.total

function start() {
  sound.unlock()
  race.start()
  accumulator = 0
  time = performance.now()
  dirty = true
}

function pause() {
  race.pause()
  down.clear()
  accumulator = 0
  time = performance.now()
  dirty = true
}

function audio() {
  sound.unlock()
  sound.toggle()
  hud.preferences(sound.muted, view.high)
}

function quality() {
  view.high = !view.high
  view.resize()
  hud.preferences(sound.muted, view.high)
  dirty = true
}

hud.preferences(sound.muted, view.high)
for (const [id, handler] of Object.entries({ start, resume: pause, again: start, sound: audio, quality })) {
  const button = document.getElementById(id)!
  button.addEventListener('click', () => {
    button.blur()
    handler()
  })
}
addEventListener('resize', () => { view.resize(); dirty = true })
addEventListener('keydown', e => {
  if (!controls.has(e.code) || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return
  e.preventDefault()
  if (e.repeat) return
  down.add(e.code)
  if (e.code === 'Enter' && (race.phase === 'menu' || race.phase === 'finished')) start()
  if (e.code === 'Escape') pause()
  if (e.code === 'KeyM') audio()
  if (e.code === 'KeyQ') quality()
  if (e.code === 'KeyR') race.reset()
})
addEventListener('keyup', e => down.delete(e.code))
addEventListener('blur', () => {
  down.clear()
  if (race.phase === 'racing') pause()
})

Object.defineProperty(window, '__RACE_DEBUG__', {
  value: Object.freeze({
    getState: () => Object.freeze({
      ...race.snapshot(), ...view.diagnostics(),
      muted: sound.muted, audio: sound.status, highQuality: view.high,
    }),
  }),
})

function draw(now: number) {
  requestAnimationFrame(draw)
  if (!dirty && (race.phase === 'paused' || race.phase === 'finished')) return
  dirty = false
  const dt = Math.max(0, Math.min(0.25, (now - time) / 1000))
  time = now
  const key = (a: string, b: string) => down.has(a) || down.has(b)
  const input = {
    throttle: key('KeyW', 'ArrowUp'), brake: key('KeyS', 'ArrowDown'),
    steer: Number(key('KeyD', 'ArrowRight')) - Number(key('KeyA', 'ArrowLeft')),
    drift: key('ShiftLeft', 'ShiftRight'), boost: down.has('Space'),
  }
  accumulator += dt
  while (accumulator >= DT) {
    view.beforeStep()
    race.step(input)
    if (race.phase === 'racing') view.effects.step(race, DT)
    accumulator -= DT
  }
  if (race.best !== lastLap || race.records.total !== lastTotal) {
    saveRecords(race.records)
    lastLap = race.best
    lastTotal = race.records.total
  }
  sound.sync(race, input.throttle)
  view.render(dt, input.brake, accumulator / DT)
  hud.draw(race)
}
requestAnimationFrame(draw)
