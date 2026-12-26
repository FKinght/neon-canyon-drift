import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Track, angle } from '../reference/dist-sim/track.js'
import { DT, advance, spawn, neutral, lateralLimit } from '../reference/dist-sim/vehicle.js'
import { Race, ghostAt } from '../reference/dist-sim/race.js'

const asset = (name, target = 'reference') =>
  readFileSync(new URL('../' + target + '/assets/' + name + '.json', import.meta.url), 'utf8')
const spec = JSON.parse(asset('vehicle-spec'))
const circuit = JSON.parse(asset('track-canyon'))
const track = new Track(circuit)
const gas = { ...neutral(), throttle: true }
const braking = { ...neutral(), brake: true }
const bend = { ...gas, steer: 1 }
const slide = { ...bend, drift: true }
const boost = { ...gas, boost: true }
const near = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b)
const step = (r, keys, n = 1) => { for (let i = 0; i < n; i++) r.step(keys) }
const drive = (v, keys, n = 1) => {
  for (let i = 0; i < n; i++) advance(v, keys, spec, 0, circuit.width)
}

function start() {
  const race = new Race(track, spec)
  race.start()
  step(race, neutral(), 180)
  assert.equal(race.phase, 'racing')
  return race
}

test('P01 starter and reference share exact circuit, controls and SI units', () => {
  for (const name of ['vehicle-spec', 'track-canyon']) assert.equal(asset(name), asset(name, 'starter'))
  assert.equal(circuit.laps, 3)
  assert.equal(track.gates.length, 6)
  assert.equal(track.gates[0], 0)
  assert.equal(spec.bodyWidth, 2.16)
  assert.equal(spec.maxSpeed, 63)
  assert.equal(DT, 1 / 60)
  assert.ok(track.gates.slice(1).every((g, i) => g > track.gates[i] + 300))
})

test('P02 periodic 3D arc length, continuous seam, bounded grade and turning radius', t => {
  const L = track.length
  assert.ok(L > 2500 && L < 2600)
  assert.deepEqual(track.sample(0), track.sample(L))
  const a = track.sample(-0.001), b = track.sample(0.001)
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.0021)
  assert.ok(Math.abs(angle(a.yaw - b.yaw)) < 0.0001)
  let min = Infinity, max = -Infinity, radius = Infinity, grade = 0
  for (let s = 0; s < L; s += 0.5) {
    const p = track.sample(s), q = track.sample(s + 0.5)
    near(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), 0.5, 0.001)
    assert.ok(Math.abs(angle(q.yaw - p.yaw)) < 0.012)
    radius = Math.min(radius, 1 / Math.abs(p.curvature))
    min = Math.min(min, p.y)
    max = Math.max(max, p.y)
    grade = Math.max(grade, Math.abs(p.pitch))
  }
  assert.ok(max - min > 24 && radius > 45 && grade < 0.11)
  t.diagnostic('length ' + L.toFixed(2) + ' m, elevation span ' + (max - min).toFixed(2) +
    ' m, min radius ' + radius.toFixed(2) + ' m')
})

test('P03 no XZ crossings, either rail or centreline, with >32 m nonlocal clearance', t => {
  const n = Math.ceil(track.length / 2)
  const orient = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
  const points = d => Array.from({length:n}, (_, i) => track.sample(i / n * track.length, d))
  const middle = points(0), left = points(-circuit.width / 2), right = points(circuit.width / 2)
  let gap2 = Infinity
  function intersects(a, b, c, d) {
    if (Math.max(a.x, b.x) < Math.min(c.x, d.x) || Math.max(c.x, d.x) < Math.min(a.x, b.x) ||
        Math.max(a.z, b.z) < Math.min(c.z, d.z) || Math.max(c.z, d.z) < Math.min(a.z, b.z)) return false
    return orient(a,b,c) * orient(a,b,d) <= 0 && orient(c,d,a) * orient(c,d,b) <= 0
  }
  for (let i = 0; i < n; i++) {
    const u = (i + 1) % n
    assert.ok(orient(left[i], right[i], right[u]) < 0)
    assert.ok(orient(left[i], right[u], left[u]) < 0)
    for (let j = i; j < n; j++) {
      const v = (j + 1) % n
      const diff = Math.min(j - i, n - j + i)
      if (diff * track.length / n > 40) {
        const a = middle[i], b = middle[j]
        gap2 = Math.min(gap2, (a.x - b.x) ** 2 + (a.z - b.z) ** 2)
      }
      if (diff > 1) {
        for (const line of [middle, left, right]) {
          if (intersects(line[i], line[u], line[j], line[v])) assert.fail('intersection ' + i + ',' + j)
        }
      }
      if (intersects(left[i], left[u], right[j], right[v]) || intersects(right[i], right[u], left[j], left[v])) {
        assert.fail('rail crossing ' + i + ',' + j)
      }
    }
  }
  assert.ok(Math.sqrt(gap2) > 32)
  t.diagnostic('minimum gap for samples >40 m apart by arc ' + Math.sqrt(gap2).toFixed(2) + ' m')
})

test('P04 menu and all 180 countdown ticks reject a false start', () => {
  const race = new Race(track, spec)
  const before = race.snapshot()
  step(race, gas, 60)
  assert.deepEqual(race.snapshot(), before)
  race.start()
  for (const n of [3, 2, 1]) {
    assert.equal(race.snapshot().countdown, n)
    step(race, slide, 60)
    assert.deepEqual(race.car, spawn())
    assert.equal(race.total, 0)
  }
  assert.equal(race.phase, 'racing')
  race.step(gas)
  assert.ok(race.car.s > 0)
  near(race.total, DT)
})

test('P05 speed grows monotonically to cap, steering tap fades with speed', () => {
  const v = spawn()
  for (let i = 0; i < 600; i++) {
    const old = v.speed
    drive(v, gas)
    assert.ok(v.speed >= old && v.speed <= spec.maxSpeed)
    if (i === 179) assert.ok(v.s > 50)
  }
  assert.equal(v.speed, spec.maxSpeed)
  const slow = { ...spawn(), speed: 16 }, fast = { ...spawn(), speed: 59 }
  drive(slow, bend, 8)
  drive(fast, bend, 8)
  assert.ok(fast.heading > 0 && slow.heading > fast.heading * 1.25)
  assert.equal(fast.steer, slow.steer)
})

test('P06 braking precedes reverse, reverse is capped, throttle recovers', () => {
  const v = { ...spawn(), speed: 32 }
  drive(v, braking, 30)
  assert.ok(v.speed > 0 && v.speed < 17)
  drive(v, braking, 240)
  assert.equal(v.speed, -spec.reverseLimit)
  const before = v.s
  drive(v, braking, 60)
  near(v.s, before - spec.reverseLimit)
  drive(v, gas, 120)
  assert.ok(v.speed > 10)
})

test('P07 drift requires speed and steering, increases yaw and decays on release', () => {
  const v = spawn()
  drive(v, slide, 30)
  assert.ok(!v.drifting && v.slip === 0 && v.nitro === 0)
  const straight = { ...spawn(), speed: 30 }
  drive(straight, { ...gas, drift: true }, 30)
  assert.equal(straight.drifting, false)
  const normal = { ...spawn(), speed: 38 }, drift = { ...normal }
  drive(normal, bend, 24)
  drive(drift, slide, 24)
  assert.ok(drift.drifting && drift.slip > 0.25 && drift.nitro > 9)
  assert.ok(drift.heading > normal.heading * 1.35 && drift.d > normal.d)
  const atRelease = drift.slip
  drive(drift, gas)
  assert.ok(!drift.drifting && drift.slip < atRelease && drift.slip > atRelease * 0.85)
  drive(drift, gas, 60)
  assert.ok(Math.abs(drift.slip) < 0.01)
})

test('P08 boost spends fuel, increases acceleration and top speed, ends at zero', () => {
  const v = { ...spawn(), speed: 40, nitro: 100 }, normal = { ...v }
  drive(v, boost, 60)
  drive(normal, gas, 60)
  near(v.nitro, 70)
  assert.ok(v.boosting && v.speed > normal.speed + 10)
  drive(v, boost, 120)
  assert.ok(v.speed > spec.maxSpeed + 12 && v.speed <= spec.boostMaxSpeed)
  drive(v, boost, 30)
  assert.equal(v.nitro, 0)
  assert.equal(v.boosting, false)
  drive(v, gas, 120)
  assert.equal(v.speed, spec.maxSpeed)
  const full = { ...spawn(), speed: 20, nitro: 99 }
  drive(full, slide, 20)
  assert.equal(full.nitro, 100)
})

test('P09 either guardrail constrains rotated footprint, slows once and allows escape', () => {
  for (const sign of [-1,1]) {
    const v = { ...spawn(), speed: 62 }
    let impact = 0
    for (let i = 0; i < 900; i++) {
      const old = v.speed
      drive(v, { ...slide, steer: sign })
      assert.ok(Math.abs(v.d) <= lateralLimit(spec, circuit.width, v.heading + v.slip) + 1e-9)
      if (v.impact === 1) {
        assert.ok(v.speed < 0.7 * old)
        impact++
      }
    }
    assert.ok(impact >= 1 && impact <= 3)
    assert.equal(impact, v.hits)
    const before = v.s
    drive(v, { ...bend, steer: -sign }, 45)
    assert.ok(Math.abs(v.d) < 5 && v.s > before + 5 && !v.contact)
  }
})

test('P10 first gate awards exactly once, reversing over it cannot farm energy', () => {
  const race = start()
  while (!race.passed && race.ticks < 1200) race.step(gas)
  assert.equal(race.passed, 1)
  assert.equal(race.next, 2)
  near(race.car.nitro, spec.gateCharge)
  near(race.lastGate, track.gates[1])
  step(race, braking, 240)
  assert.ok(race.car.s < race.lastGate)
  step(race, gas, 240)
  assert.ok(race.car.s > race.lastGate)
  near(race.car.nitro, spec.gateCharge)
  assert.equal(race.passed, 1)
})

test('P11 out-of-order and reverse crossings are rejected at all six gates', () => {
  const race = start()
  step(race, braking, 120)
  assert.ok(race.car.s < 0 && race.passed === 0)
  step(race, gas, 180)
  assert.ok(race.car.s > 0 && race.passed === 0)
  // Only individual negative cases use constructed boundary states. P13 drives every metre.
  for (let gate = 1; gate <= 6; gate++) {
    const expected = race.targetS
    const wrong = gate < 5 ? track.gates[gate + 1] : gate === 5 ? track.length : track.length + track.gates[1]
    Object.assign(race.car, { s: wrong - 0.05, speed: 12 })
    race.step(gas)
    assert.ok(race.car.s > wrong)
    assert.equal(race.passed, gate - 1)
    Object.assign(race.car, { s: expected + 0.05, speed: -10 })
    race.step(braking)
    assert.ok(race.car.s < expected)
    assert.equal(race.passed, gate - 1)
    assert.equal(race.laps.length, 0)
    Object.assign(race.car, { s: expected - 0.05, speed: 12 })
    race.step(gas)
    assert.equal(race.passed, gate)
  }
  assert.equal(race.laps.length, 1)
  assert.equal(race.car.nitro, 100)
  assert.equal(race.next, 1)
  near(race.targetS, track.length + track.gates[1])
})

test('P12 pause freezes every observable field, reset returns to last valid CP with penalty', () => {
  const race = start()
  step(race, gas, 800)
  assert.ok(race.passed >= 1)
  race.pause()
  assert.equal(race.phase, 'paused')
  const snapshot = race.snapshot()
  race.reset()
  step(race, slide, 600)
  assert.deepEqual(race.snapshot(), snapshot)
  race.pause()
  race.step(gas)
  assert.ok(race.total > snapshot.totalTime)
  const { lastGate, total, next, passed } = race
  race.reset()
  near(race.total, total + 2)
  assert.equal(race.passed, passed)
  assert.equal(race.next, next)
  assert.equal(race.car.s, lastGate)
  for (const k of ['heading', 'slip', 'd', 'speed']) assert.equal(race.car[k], 0)
  assert.equal(race.car.nitro, snapshot.nitro)
  step(race, gas, 60)
  assert.ok(race.car.s > lastGate && race.passed === passed)
})

// A discrete steering policy, sampled at 10 Hz, not a path assignment.
function completeRace() {
  const race = start(), events = [], traces = []
  let steer = 0, maxOffset = 0
  for (let i = 0; i < 60 * 240 && race.phase !== 'finished'; i++) {
    const v = race.car
    const k = track.sample(v.s + v.speed * 0.24).curvature
    const rate = spec.steeringRate / (1 + spec.speedDamping * v.speed)
    const demand = k * v.speed * (1 - spec.cornerAssist) / rate - v.d * 0.09 - v.heading * 1.5
    if (i % 6 === 0) steer = Math.abs(demand) > 0.33 ? Math.sign(demand) : 0
    const drift = Math.abs(k) > 0.007 && Math.abs(demand) > 0.35
    const before = race.passed, expected = race.next
    race.step({ ...gas, steer, drift, boost: !drift && v.nitro > 0 })
    if (race.passed > before) events.push(expected)
    maxOffset = Math.max(maxOffset, Math.abs(v.d))
    if (i % 60 === 0) traces.push(race.snapshot())
  }
  return { race, events, traces, maxOffset }
}

test('P13 keyboard-like steering, 18 ordered gates, three timed laps and frozen finish', t => {
  const { race, events, maxOffset } = completeRace()
  assert.deepEqual(events, Array(3).fill([1,2,3,4,5,0]).flat())
  assert.equal(race.phase, 'finished')
  assert.equal(race.lap, 3)
  assert.equal(race.laps.length, 3)
  assert.equal(race.car.hits, 0)
  assert.ok(maxOffset < 6)
  assert.ok(race.car.s >= 3 * track.length)
  near(race.laps.reduce((a, b) => a + b, 0), race.total)
  near(race.records.total, race.total)
  near(race.best, Math.min(...race.laps))
  t.diagnostic('splits ' + race.laps.map(n => n.toFixed(3)).join(' / ') +
    ' s, total ' + race.total.toFixed(3) + ' s, max offset ' + maxOffset.toFixed(2) + ' m')
  const snapshot = race.snapshot()
  race.pause()
  race.reset()
  step(race, gas, 300)
  assert.deepEqual(race.snapshot(), snapshot)
  race.start()
  assert.equal(race.phase, 'countdown')
  assert.equal(race.laps.length, 0)
  assert.equal(race.passed, 0)
  assert.equal(race.total, 0)
  assert.equal(race.best, snapshot.bestLap)
})

test('P14 fastest lap keeps a monotonic, interpolatable ghost, isolated from snapshots', t => {
  const { race } = completeRace()
  const ghost = race.records.lap
  const { frames, time } = ghost
  assert.ok(frames.length > 300)
  assert.ok(frames.every((a, i) => a.every(Number.isFinite) && (!i || a[0] > frames[i - 1][0])))
  near(frames[0][1], 0)
  near(frames.at(-1)[1], track.length)
  assert.equal(ghostAt(ghost, -1), null)
  assert.equal(ghostAt(ghost, time + 0.01), null)
  near(ghostAt(ghost, time)[1], track.length)
  const a = frames[25], b = frames[26]
  const probe = ghostAt(ghost, (a[0] + b[0]) / 2)
  near(probe[1], (a[1] + b[1]) / 2)
  assert.deepEqual(ghostAt(JSON.parse(JSON.stringify(ghost)), time / 3), ghostAt(ghost, time / 3))
  const snap = race.snapshot()
  snap.laps.length = 0
  assert.equal(race.laps.length, 3)
  t.diagnostic(frames.length + ' samples, best ' + time.toFixed(3) + ' s')
})

test('P15 two complete drives produce identical snapshots, splits and ghost samples', () => {
  const a = completeRace(), b = completeRace()
  assert.deepEqual(a.traces, b.traces)
  assert.deepEqual(a.race.laps, b.race.laps)
  assert.deepEqual(a.race.records, b.race.records)
})

test('P16 reset gap never interpolates a ghost through the track; a slower lap cannot overwrite it', () => {
  const race = start()
  step(race, gas, 240)
  const before = race.total
  race.reset()
  while (race.laps.length < 1 && race.total < 160) race.step(gas)
  assert.equal(race.laps.length, 1)
  const best = race.records.lap
  assert.ok(ghostAt(best, before + 1)[1] > 80)
  near(ghostAt(best, before + 2)[1], 0)
  step(race, neutral(), 60 * 30)
  while (race.laps.length < 2 && race.total < 340) race.step(gas)
  assert.equal(race.laps.length, 2)
  assert.ok(race.laps[1] > race.laps[0])
  assert.equal(race.records.lap, best)
})

test('P17 mixed forward, reverse and boost inputs on the full circuit stay finite and bounded', () => {
  let seed = 15244
  const next = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const race = start()
  let keys = neutral()
  for (let i = 0; i < 36000; i++) {
    if (i % 27 === 0) keys = {throttle: next() > 0.1, brake: next() > 0.83,
      steer: Math.round(next() * 2) - 1, drift: next() > 0.2, boost: next() > 0.55}
    race.step(keys)
    const v = race.car
    assert.ok(v.speed >= -spec.reverseLimit && v.speed <= spec.boostMaxSpeed)
    assert.ok(v.nitro >= 0 && v.nitro <= 100)
    assert.ok(Number.isFinite(v.s) && Number.isFinite(v.d))
    assert.ok(Math.abs(v.d) <= lateralLimit(spec, circuit.width, v.heading + v.slip) + 1e-9)
    if (race.phase === 'finished') race.start()
  }
})
