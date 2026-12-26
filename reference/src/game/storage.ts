import { emptyRecords } from '../sim/race.js'
import type { Frame, Records } from '../sim/race.js'

export const storageKey = 'neon-canyon.NC-01.v1'

export function readRecords(): Records {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw || raw.length > 3_000_000) return emptyRecords()
    const { lap, total } = JSON.parse(raw)
    const result = emptyRecords()
    if (Number.isFinite(total) && total > 0) result.total = total
    if (!lap || !Array.isArray(lap.frames) || lap.frames.length < 2 || lap.frames.length > 18001 ||
        !Number.isFinite(lap.time) || lap.time <= 0) return result
    let prev = -1
    for (const frame of lap.frames as Frame[]) {
      if (!Array.isArray(frame) || frame.length !== 6 || !frame.every(Number.isFinite) ||
          frame[0] <= prev || frame[0] < 0 || Math.abs(frame[2]) > 9) return result
      prev = frame[0]
    }
    if (lap.frames[0][0] === 0 && prev === lap.time) result.lap = lap
    return result
  } catch {
    return emptyRecords()
  }
}

export function saveRecords(records: Records) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records))
  } catch {
    // The current session still works in a private context with storage disabled.
  }
}
