import { mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs, isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { launch, serve, flags } from './browser.mjs'
import { pixels, stats, changed } from './pixels.mjs'

const { values } = parseArgs({ options: {
  target: { type: 'string', default: '../reference' },
  out: { type: 'string', default: 'reports/ref_report.json' },
} })
const target = resolve(values.target)
const output = resolve(values.out)
const report = {
  target: basename(target), status: 'FAIL', started: new Date().toISOString(), node: process.version,
  flags, viewport: { width: 1600, height: 900 }, clock: 'Playwright fixed clock + real-time smoke',
  assertions: [], screenshots: [], consoleErrors: [], pageErrors: [], externalRequests: [],
}
function log(id, name, pass, data) {
  const status = pass ? 'PASS' : 'FAIL'
  report.assertions.push({ id, name, status, data })
  console.log('[' + status + '] ' + id + ' ' + name)
}
function check(id, name, pass, data = {}) {
  log(id, name, pass, data)
  if (!pass) throw new Error(id + ' ' + name)
}
const read = page => page.evaluate(() => window.__RACE_DEBUG__?.getState())
const visible = (page, id) => page.locator('#' + id).isVisible()
const field = (page, id) => page.locator('#' + id).textContent({timeout: 2500})
const stamp = text => {
  const [m, s] = text.split(':')
  return Number(m) * 60 + Number(s)
}

let browser, server
async function watch(page) {
  page.setDefaultTimeout(20000)
  page.on('console', msg => { if (msg.type() === 'error') report.consoleErrors.push(msg.text()) })
  page.on('pageerror', err => report.pageErrors.push(err.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.protocol.startsWith('http') && url.origin !== server.url) {
      report.externalRequests.push(url.origin)
      return route.abort()
    }
    return route.continue()
  })
}

async function shot(page, name) {
  const path = join(dirname(output), 'screenshots', name + '.png')
  await mkdir(dirname(path), {recursive: true})
  const image = await page.screenshot({ path, type: 'png', timeout: 30000 })
  report.screenshots.push({ file: 'screenshots/' + name + '.png',
    width: image.readUInt32BE(16), height: image.readUInt32BE(20), bytes: image.length,
    sha256: createHash('sha256').update(image).digest('hex') })
}

// Every input goes through mouse/keyboard. Only the browser clock is advanced.
// No state injection or game-specific shortcut advances a vehicle or a checkpoint.
async function drive(page) {
  await watch(page)
  const date = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time: date})
  await page.clock.pauseAt(new Date(+date + 10000))
  const advance = async ms => {
    while (ms > 200) {
      await page.clock.fastForward(200)
      ms -= 200
    }
    if (ms) await page.clock.fastForward(ms)
  }
  const down = key => page.keyboard.down(key)
  const up = key => page.keyboard.up(key)
  const press = key => page.keyboard.press(key)
  const state = () => read(page)
  await page.goto(server.url, {waitUntil:'load', timeout:60000})
  await advance(100)
  const probe = await page.evaluate(() => {
    const api = window.__RACE_DEBUG__
    const descriptor = Object.getOwnPropertyDescriptor(window, '__RACE_DEBUG__')
    const canvas = document.querySelector('canvas')
    const gl = canvas?.getContext('webgl2')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      webgl: !!gl, renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      width: canvas?.width, height: canvas?.height,
      readOnly: !!api && !descriptor.writable && !descriptor.configurable && Object.isFrozen(api) &&
        Object.keys(api).join() === 'getState' && typeof api.getState === 'function' && Object.isFrozen(api.getState()),
      menu: api?.getState().phase === 'menu',
    }
  })
  check('E00', 'WebGL2 canvas is mounted', probe.webgl && probe.width > 0 && probe.height > 0, probe)
  check('E01', 'read-only getState() and interactive menu', probe.readOnly && probe.menu && await visible(page,'start'), probe)
  const idsUnique = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]'), el => el.id)
    return new Set(ids).size === ids.length
  })
  const menu = stats(await pixels(page))
  check('E02', 'nonblack, detailed WebGL frame and unique DOM ids', idsUnique && menu.mean > 18 &&
    menu.variance > 350 && menu.entropy > 4 && menu.nonblack > 0.7, menu)
  await shot(page, '01_menu')
  await press('m')
  const mute = await state()
  await press('m')
  await press('q')
  const high = await state()
  check('E03', 'M mute/unmute and Q high quality', mute.muted && !high.muted && high.highQuality &&
    high.pixelRatio <= 2, {audio:high.audio, pixelRatio:high.pixelRatio})
  const start = await page.locator('#start').boundingBox()
  await page.mouse.click(start.x + start.width / 2, start.y + start.height / 2)
  await down('w')
  const counts = []
  let locked = true
  for (const ms of [100, 1000, 1000, 800]) {
    await advance(ms)
    const s = await state()
    counts.push(await field(page,'countdown'))
    locked &&= s.phase === 'countdown' && s.speed === 0 && s.distance === 0 && s.totalTime === 0
  }
  await advance(200)
  const go = await state()
  counts.push(await field(page,'countdown'))
  check('E04', '3-2-1-GO locks held throttle until racing', locked &&
    counts.join() === '3,2,1,1,GO' && go.phase === 'racing' && go.totalTime < 0.2, {counts})
  await advance(600)
  const first = await pixels(page)
  const t0 = stamp(await field(page, 'time'))
  await advance(1900)
  const second = await pixels(page)
  const straight = await state()
  const t1 = stamp(await field(page,'time'))
  const speed = Number(await field(page,'speed'))
  const shown = await page.evaluate(() => {
    const route = document.querySelector('#route')
    const {data} = route.getContext('2d').getImageData(0, 0, route.width, route.height)
    let white = 0, yellow = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 209 && data[i + 1] > 205) {
        if (data[i + 2] > 215) white++
        if (data[i + 2] < 110) yellow++
      }
    }
    return {white, yellow}
  })
  check('E05', 'W moves >50 m, live km/h and increasing HUD timers, route and badges', straight.distance > 50 &&
    Math.hypot(straight.x, straight.z) > 50 && t1 > t0 + 1 && Math.abs(straight.totalTime - t1) < 0.002 &&
    speed === Math.round(straight.speedKmh) && shown.white > 1000 && shown.yellow > 200 &&
    await visible(page, 'route') && !(await visible(page, 'drift')) && !(await visible(page, 'nitro')) &&
    stamp(await field(page, 'split')) === t1 && await field(page, 'lap') === '01',
    {distance:straight.distance, t0, t1, speed, map:shown})
  const frames = [stats(first), stats(second)], fraction = changed(first, second)
  check('E06', 'detailed racing pixels and motion between rendered frames',
    frames.every(m => m.mean > 18 && m.nonblack > 0.7 && m.variance > 350 && m.entropy > 4) &&
    fraction > 0.08 && straight.fov > go.fov,
    { frames, changedAtLeast8:fraction, fov:[go.fov, straight.fov] })
  await shot(page, '02_racing_straight')
  await down('Shift')
  await down('d')
  await advance(440)
  const drift = await state()
  check('E07', 'Shift+D builds slip and charge; drift badge shown', drift.drift && drift.slip > 0.2 &&
    drift.nitro > straight.nitro + 5 && drift.offset > 1 && await visible(page,'drift'),
    {slip:drift.slip, charge:drift.nitro, offset:drift.offset})
  await down('Space')
  await advance(160)
  const burst = await state()
  check('E08', 'Space accelerates, spends fuel, widens FOV and shows both badges', burst.boosting && burst.drift &&
    burst.speed > drift.speed + 2 && burst.nitro < drift.nitro - 2 && burst.fov > drift.fov + 2 &&
    await visible(page,'nitro') && await visible(page,'drift'),
    {speed:[drift.speed, burst.speed], charge:[drift.nitro, burst.nitro], fov:[drift.fov, burst.fov]})
  await shot(page, '03_drift_nitro')
  await up('Space')
  let hit = null, maxOffset = 0, maxCamera = 0, minHeight = Infinity
  const monitor = s => {
    maxOffset = Math.max(maxOffset, Math.abs(s.offset))
    maxCamera = Math.max(maxCamera, Math.abs(s.cameraOffset))
    minHeight = Math.min(minHeight, s.cameraHeight)
  }
  for (let i = 0; i < 18; i++) {
    await advance(50)
    const s = await state()
    monitor(s)
    if (!hit && s.collisions > 0) hit = s
  }
  check('E09', 'rail impact slows car, confines body and camera', hit && hit.impact > 0.6 &&
    hit.speed < burst.speed * 0.8 && maxOffset < 7.93 && maxCamera <= 7 && minHeight > 1.8,
    {speed:hit?.speed, hits:hit?.collisions, maxOffset, maxCamera, minHeight})
  await up('Shift')
  await up('d')
  await up('w')
  await press('r')
  await advance(100)
  const grid = await state()
  check('E10', 'R resets to CP0 without awarding progress', grid.resets === 1 && !grid.passed &&
    grid.distance === 0 && grid.speed === 0 && grid.offset === 0 && !grid.drift, {total:grid.totalTime})
  await down('ArrowUp')
  let steering = 0
  const steer = async turn => {
    if (turn === steering) return
    if (steering) await up(steering < 0 ? 'ArrowLeft' : 'ArrowRight')
    steering = turn
    if (turn) await down(turn < 0 ? 'ArrowLeft' : 'ArrowRight')
  }
  let s = grid
  const move = async () => {
    const demand = -s.offset * 0.115 - s.heading * 1.8
    await steer(Math.abs(demand) > 0.35 ? Math.sign(demand) : 0)
    await advance(200)
    s = await state()
    monitor(s)
  }
  for (let i = 0; s.distance < 350 && i < 70; i++) await move()
  await press('Escape')
  await advance(100)
  const paused = await state()
  await down('s')
  await press('r')
  await advance(1200)
  const frozen = await state()
  await up('s')
  await up('ArrowUp')
  await steer(0)
  check('E11', 'Esc truly freezes time, pose, energy, inputs and R', paused.phase === 'paused' &&
    isDeepStrictEqual(paused, frozen) && await visible(page, 'resume'), {distance:paused.distance,time:paused.totalTime})
  await shot(page, '04_pause_or_hud')
  await press('Escape')
  await down('ArrowUp')
  await advance(200)
  s = await state()
  check('E12', 'Esc resumes racing and ArrowUp moves', s.phase === 'racing' && s.totalTime > paused.totalTime &&
    s.distance > paused.distance && s.speed > 30, {time:s.totalTime, distance:s.distance})
  for (let i = 0; s.passed < 1 && i < 15; i++) await move()
  await up('ArrowUp')
  await steer(0)
  const gate = s
  await press('r')
  await advance(100)
  s = await state()
  check('E13', 'CP1 bonus, CP2 target and reset preserve progress', gate.passed === 1 && gate.nitro >= 18 &&
    s.passed === 1 && s.nextCP === 2 && s.distance === s.lastGate && s.distance > 390 && s.speed === 0 &&
    s.resets === 2 && s.totalTime >= gate.totalTime + 2 && await field(page,'progress') === '01 / 06',
    {gate:gate.lastGate, charge:gate.nitro, afterReset:s.distance, target:s.nextCP})
  await down('ArrowDown')
  await advance(1100)
  const backwards = await state()
  await up('ArrowDown')
  check('E14', 'ArrowDown reverses with warning and no extra checkpoint', backwards.distance < s.distance &&
    backwards.speed < 0 && backwards.passed === s.passed && (await field(page,'notice')).includes('逆行'),
    {speed:backwards.speed, passed:backwards.passed})
  await press('r')
  await advance(100)
  await page.setViewportSize({ width: 640, height: 360 })
  await down('ArrowUp')
  s = await state()
  const visits = [1]
  let sawGhost = false
  for (let i = 0; i < 900 && s.phase !== 'finished'; i++) {
    const old = s
    await move()
    if (s.passed !== old.passed) visits.push(old.nextCP)
    if (!sawGhost && s.ghostVisible && s.ghostSamples > 200 && s.ghostDistance !== null) {
      sawGhost = await visible(page, 'ghostKey')
    }
  }
  await steer(0)
  await up('ArrowUp')
  check('E15', 'three driven laps, ordered gates, safe camera and finish splits', s.phase === 'finished' &&
    s.laps.length === 3 && s.passed === 18 && visits.join() === Array(3).fill([1,2,3,4,5,0]).flat().join() &&
    (await page.locator('#splits div').count()) === 3 && await visible(page,'again') &&
    Math.abs(stamp(await field(page,'result')) - s.totalTime) < 0.002 &&
    maxOffset < 7.93 && maxCamera <= 7 && minHeight > 1.8,
    {visits, laps:s.laps, total:s.totalTime, maxOffset, maxCamera, minHeight, frames:s.frames})
  check('E16', 'visible 3D ghost, map legend and fastest split selected', sawGhost &&
    s.bestLap === Math.min(...s.laps) && s.bestTotal === s.totalTime, {sawGhost, best:s.bestLap, samples:s.ghostSamples})
  await press('Enter')
  await advance(100)
  const fresh = await state()
  check('E17', 'Enter restarts a new countdown without erasing records', fresh.phase === 'countdown' &&
    fresh.passed === 0 && fresh.totalTime === 0 && fresh.bestLap === s.bestLap)
  await page.reload({waitUntil:'load', timeout:60000})
  await advance(120)
  const loaded = await state()
  check('E18', 'persistent PB and replay survive reload', loaded.phase === 'menu' &&
    loaded.bestLap === s.bestLap && loaded.bestTotal === s.totalTime && loaded.ghostSamples === s.ghostSamples &&
    await visible(page,'pb'), {best:loaded.bestLap, total:loaded.bestTotal, samples:loaded.ghostSamples})
}

// Separate unmodified wall clock. Only the two optional platform features are denied.
async function fallback(page) {
  await watch(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined })
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage disabled for test', 'SecurityError') },
    })
  })
  await page.goto(server.url, {waitUntil:'load',timeout:60000})
  await page.waitForFunction(() => window.__RACE_DEBUG__?.getState().frames >= 2)
  const start = await read(page)
  const wall = performance.now()
  await page.keyboard.press('Enter')
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.__RACE_DEBUG__.getState().distance > 50, null, {timeout:60000})
  await page.keyboard.up('w')
  const s = await read(page)
  const seconds = (performance.now() - wall) / 1000
  check('E19', 'wall-clock Enter/W run with audio and storage denied; DPR 3 clamped', s.phase === 'racing' &&
    s.distance > 50 && s.audio === 'silent' && s.pixelRatio <= 2 && start.pixelRatio <= 2 &&
    seconds >= 5 && s.frames > start.frames + 20, {dpr:[start.pixelRatio,s.pixelRatio],
      wallSeconds:seconds, distance:s.distance, frames:s.frames - start.frames})
}

try {
  await mkdir(dirname(output), {recursive:true})
  server = await serve(target)
  const launchResult = await launch()
  browser = launchResult.browser
  report.browser = launchResult.name + ' ' + browser.version()
  console.log('Testing ' + report.target + ' with ' + report.browser)
  const primary = await browser.newPage({ viewport: report.viewport, deviceScaleFactor: 1 })
  await drive(primary)
  await primary.close()
  const compat = await browser.newPage({ viewport:{ width:560,height:360 }, deviceScaleFactor:3 })
  await fallback(compat)
  await compat.close()
  check('E20', 'four high-resolution PNGs', report.screenshots.length === 4 &&
    report.screenshots.every(s => s.width >= 1440 && s.height >= 810 && s.bytes > 80000))
} catch (e) {
  report.error = e.message
  console.error('Stopped: ' + e.message)
} finally {
  for (const resource of [browser, server]) {
    try { await resource?.close() }
    catch (e) { report.error = 'Cleanup: ' + e.message }
  }
  log('E21', 'zero console.error, pageerror and external requests',
    !report.consoleErrors.length && !report.pageErrors.length && !report.externalRequests.length,
    {consoleErrors:report.consoleErrors.length, pageErrors:report.pageErrors.length, external:report.externalRequests.length})
  const passed = report.assertions.filter(a => a.status === 'PASS').length
  if (!report.error && passed === 22 && passed === report.assertions.length) report.status = 'PASS'
  report.finished = new Date().toISOString()
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
  console.log(report.status + ' ' + passed + '/' + report.assertions.length + ' checks passed, ' +
    report.screenshots.length + ' screenshots, ' + values.out)
  if (report.status !== 'PASS') process.exitCode = 1
}
