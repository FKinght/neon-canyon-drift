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

// TODO R2–R4, R7. Replace this stationary stub with one 1/60 s simulation step.
// s is signed unwrapped arc length in metres. d is lateral offset, right positive.
// All angles use radians, speed is m/s, curvature is radians per metre.
export function advance(v: Vehicle, input: Input, spec: VehicleSpec, curvature: number, width: number): void {
  void [v, input, spec, curvature, width]
}
