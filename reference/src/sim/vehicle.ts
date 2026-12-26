import { clamp } from './track.js'

export const DT = 1 / 60

export interface VehicleSpec {
  bodyWidth: number
  bodyLength: number
  maxSpeed: number
  boostMaxSpeed: number
  reverseLimit: number
  acceleration: number
  boostAcceleration: number
  brake: number
  reverseAcceleration: number
  coast: number
  drag: number
  steeringRate: number
  speedDamping: number
  steeringResponse: number
  headingRecovery: number
  cornerAssist: number
  driftMinSpeed: number
  driftSteering: number
  driftAngle: number
  driftCharge: number
  gateCharge: number
  boostDrain: number
  impactRetention: number
  resetPenalty: number
}

export interface Input {
  throttle: boolean
  brake: boolean
  steer: number
  drift: boolean
  boost: boolean
}

export interface Vehicle {
  s: number
  d: number
  speed: number
  steer: number
  heading: number
  slip: number
  drifting: boolean
  boosting: boolean
  nitro: number
  impact: number
  hits: number
  contact: boolean
}

export const neutral = (): Input => ({ throttle: false, brake: false, steer: 0, drift: false, boost: false })

export function spawn(s = 0): Vehicle {
  return {
    s, d: 0, speed: 0, steer: 0, heading: 0, slip: 0, drifting: false, boosting: false,
    nitro: 0, impact: 0, hits: 0, contact: false,
  }
}

const damp = (a: number, b: number, rate: number) => a + (b - a) * (1 - Math.exp(-rate * DT))

// A small reserve keeps the tyres clear of the barrier on tight inside bends.
export function lateralLimit(spec: VehicleSpec, width: number, yaw = 0) {
  return width / 2 - 0.18 - spec.bodyWidth * 0.5 * Math.abs(Math.cos(yaw)) -
    spec.bodyLength * 0.5 * Math.abs(Math.sin(yaw))
}

// One deterministic step in road coordinates. Heading is velocity relative to the
// road tangent. Slip rotates the body beyond that vector while the tyres slide.
export function advance(v: Vehicle, input: Input, spec: VehicleSpec, curvature: number, width: number) {
  const spd = Math.abs(v.speed)
  const dir = Math.sign(v.speed)
  const turn = clamp(input.steer, -1, 1)
  const peelingOff = v.contact && v.d * turn < 0
  v.steer = damp(v.steer, turn, spec.steeringResponse * (peelingOff ? 1.6 : 1))
  v.drifting = input.drift && v.speed >= spec.driftMinSpeed && Math.abs(turn) > 0.2 && !v.contact
  v.boosting = input.boost && !input.brake && v.speed >= 0 && v.nitro > 0 &&
    (v.boosting || v.nitro >= 2)
  const gain = v.drifting && !v.boosting ? spec.driftCharge : 0
  v.nitro = clamp(v.nitro + (gain - (v.boosting ? spec.boostDrain : 0)) * DT, 0, 100)

  const drive = input.throttle || v.boosting
  const limit = v.boosting ? spec.boostMaxSpeed : spec.maxSpeed
  const scrub = v.contact && !peelingOff ? Math.min(spd * 0.82, 14.5) : 0
  const resistance = spec.drag * spd * spd + (v.drifting ? 5.2 : 0) + scrub
  const braking = (input.brake && v.speed > 0) || (drive && !input.brake && v.speed < 0)
  if (braking || (!drive && !input.brake)) {
    v.speed = dir * Math.max(0, spd - ((braking ? spec.brake : spec.coast) + resistance) * DT)
  } else {
    const force = input.brake ? -spec.reverseAcceleration :
      spec.acceleration + (v.boosting ? spec.boostAcceleration : 0)
    v.speed += (force - resistance * dir) * DT
  }
  if (v.speed > limit) v.speed = Math.max(limit, v.speed - 26 * DT)
  v.speed = Math.max(-spec.reverseLimit, v.speed)

  const steerRate = spec.steeringRate / (1 + spec.speedDamping * spd) *
    Math.min(spd / 9, 1) * (v.drifting ? spec.driftSteering : 1)
  const yawRate = v.steer * steerRate * dir
  const roadRate = curvature * v.speed / Math.max(0.6, 1 - curvature * v.d)
  v.heading += (yawRate - roadRate * (1 - spec.cornerAssist)) * DT
  v.heading = damp(v.heading, 0, spec.headingRecovery * (v.drifting ? 0.84 : 1))
  const slide = v.drifting ? spec.driftAngle * v.steer : 0
  v.slip = damp(v.slip, slide, v.drifting ? 7 : 5.5)
  v.s += v.speed * DT * Math.cos(v.heading) / Math.max(0.6, 1 - curvature * v.d)
  v.d += v.speed * DT * Math.sin(v.heading)
  v.impact = Math.max(0, v.impact - DT * 2.8)

  const bound = lateralLimit(spec, width, v.heading + v.slip)
  const prev = v.contact
  // Hysteresis separates one impact from a sustained scrape, even as the body straightens.
  v.contact = Math.abs(v.d) >= bound || (prev && Math.abs(v.d) >= bound - 0.42)
  if (Math.abs(v.d) >= bound) {
    const side = Math.sign(v.d)
    const outward = v.speed * v.heading * side > 0
    v.d = side * bound
    if (!prev && v.impact === 0 && outward && spd > 2) {
      v.hits++
      v.impact = 1
      v.speed *= spec.impactRetention
    }
    if (outward) v.heading *= 0.13
    v.slip *= 0.78
    v.drifting = false
    v.d = side * Math.min(bound, lateralLimit(spec, width, v.heading + v.slip))
  }
}
