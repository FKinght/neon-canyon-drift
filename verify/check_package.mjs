import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const bytes = path => readFileSync(join(root, path))
const read = path => bytes(path).toString('utf8')
const json = path => JSON.parse(read(path))
const needed = [
  '.gitignore','README.md','ENV.md','LICENSE','LICENSES.md','RIGHTS_AND_PROVENANCE.md','prompt/REQUIREMENTS.md',
  'rubric/AGENT_PLAYTEST.md','rubric/RUBRIC.json','rubric/TRACEABILITY_MATRIX.md',
  'devlog/DESIGN_REVISIONS.md','devlog/AI_TRAJECTORY.md','devlog/PLAYTEST_FEEDBACK.md',
  'verify/package.json','verify/package-lock.json','verify/reproduce.mjs','verify/physics_sim.test.mjs',
  'verify/run_e2e.mjs','verify/browser.mjs','verify/pixels.mjs','verify/VERIFICATION_REPORT.md',
  'reference/tsconfig.sim.json','reference/src/sim/race.ts','reference/src/sim/track.ts',
  ...['starter','reference'].flatMap(dir => [
    'package.json','package-lock.json','index.html','tsconfig.json','vite.config.ts','README.md',
    'assets/track-canyon.json','assets/vehicle-spec.json','src/main.ts','src/sim/vehicle.ts',
  ].map(file => dir + '/' + file)),
]
for (const path of needed) assert.ok(bytes(path).length, path)
for (const name of ['track-canyon.json','vehicle-spec.json']) {
  assert.deepEqual(bytes('starter/assets/' + name), bytes('reference/assets/' + name))
}
for (const dir of ['starter','reference']) {
  assert.equal(json(dir + '/package.json').dependencies.three, '0.188.0')
  assert.ok(read(dir + '/src/main.ts').length > 100)
}
assert.ok(readdirSync(join(root,'reference/src/game')).length >= 5)
console.log('[PASS] A01 required files, both projects and byte-identical assets')

const licenses = read('LICENSES.md')
assert.ok(licenses.includes(read('LICENSE').trim()))
const sources = read('RIGHTS_AND_PROVENANCE.md')
for (const word of ['AI','训练','评测','改写','加工','MIT']) assert.ok(sources.includes(word), word)
const expected = new Map()
for (const dir of ['starter','reference','verify']) {
  const lock = json(dir + '/package-lock.json')
  assert.equal(lock.lockfileVersion, 3)
  for (const [path, p] of Object.entries(lock.packages)) {
    if (!path) continue
    const name = path.split('node_modules/').at(-1)
    const key = name + '@' + p.version
    assert.ok(p.integrity && p.resolved.startsWith('https://registry.npmjs.org/'), key)
    assert.ok(['MIT', 'Apache-2.0', 'ISC', 'BSD-3-Clause'].includes(p.license), key)
    if (!expected.has(key)) expected.set(key, {name, ...p, dirs:[]})
    const item = expected.get(key)
    for (const k of ['integrity','resolved','license']) assert.equal(item[k],p[k],key)
    item.dirs.push(dir)
  }
}
for (const [name,p] of expected) {
  const row = '| ' + [p.name,p.version,p.license,p.dirs.join(' / '),'[npm](' + p.resolved + ')'].join(' | ') + ' |'
  assert.ok(licenses.includes(row), name)
}
assert.equal(licenses.split('\n').filter(line => line.includes('[npm](')).length, expected.size)
console.log('[PASS] A02 MIT and ' + expected.size + ' locked package versions with SPDX, source and integrity')

const rubric = json('rubric/RUBRIC.json')
const matrix = read('rubric/TRACEABILITY_MATRIX.md')
const prompt = read('prompt/REQUIREMENTS.md')
const tests = read('verify/physics_sim.test.mjs') + read('verify/run_e2e.mjs')
const definitions = new Set([...tests.matchAll(/(?:test|check|log)\('([EP]\d\d)/g)].map(m => m[1]))
assert.equal(definitions.size, 39)
assert.equal(rubric.items.length, 25)
assert.equal(new Set(rubric.items.map(b => b.id)).size, 25)
assert.equal(rubric.items.reduce((sum, b) => sum + b.points, 0), 100)
for (let n = 1; n <= 12; n++) {
  const id = 'R' + n
  const row = matrix.split('\n').find(line => line.startsWith('| ' + id + ' |'))
  assert.ok(row && prompt.includes('## ' + id + '　'), id)
  const items = rubric.items.filter(b => b.requirement === id)
  assert.ok(items.length, id)
  for (const b of items) {
    assert.ok(row.includes(b.id) && b.criterion && b.method && b.checks.length, b.id)
    for (const check of b.checks) {
      assert.ok(definitions.has(check) || /^A0[1-5]$/.test(check), check)
      assert.ok(row.includes(check), check + ' missing from ' + id)
    }
  }
}
for (const check of definitions) assert.ok(rubric.items.some(b => b.checks.includes(check)), check)
console.log('[PASS] A03 12 requirements, 25 binary items, 100 points and 39 executable IDs')

const ref = json('verify/reports/ref_report.json')
const base = json('verify/reports/starter_report.json')
for (const r of [ref, base]) {
  assert.deepEqual(r.consoleErrors, [])
  assert.deepEqual(r.pageErrors, [])
  assert.deepEqual(r.externalRequests, [])
}
assert.equal(ref.status, 'PASS')
assert.equal(ref.target, 'reference')
assert.equal(ref.assertions.length, 22)
assert.ok(ref.assertions.every(a => a.status === 'PASS'))
for (let i = 0; i < 22; i++) assert.equal(ref.assertions[i].id, 'E' + String(i).padStart(2,'0'))
assert.equal(base.target, 'starter')
assert.equal(base.status, 'FAIL')
assert.deepEqual(base.assertions.map(a => a.id + '/' + a.status), ['E00/PASS','E01/FAIL','E21/PASS'])
assert.equal(base.screenshots.length, 0)
assert.deepEqual(ref.screenshots.map(s => s.file), ['01_menu','02_racing_straight','03_drift_nitro','04_pause_or_hud']
  .map(n => 'screenshots/' + n + '.png'))
for (const image of ref.screenshots) {
  const png = bytes('verify/reports/' + image.file)
  assert.equal(createHash('sha256').update(png).digest('hex'), image.sha256)
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(png.readUInt32BE(16), image.width)
  assert.equal(png.readUInt32BE(20), image.height)
  assert.ok(image.width >= 1440 && image.height >= 810 && png.length === image.bytes)
}
console.log('[PASS] A04 reference PASS, starter fails only E01, all four PNG hashes and dimensions match')

const ignored = new Set(['.git','node_modules','dist','dist-sim','.scratch','.vite','.cache'])
function walk(dir = '') {
  return readdirSync(join(root,dir), {withFileTypes:true}).flatMap(entry => {
    if (ignored.has(entry.name)) return []
    const name = dir ? dir + '/' + entry.name : entry.name
    return entry.isDirectory() ? walk(name) : [name]
  })
}
const files = existsSync(join(root, '.git')) ?
  execFileSync('git', ['ls-files','-z','--cached','--others','--exclude-standard'], {cwd:root, windowsHide:true})
    .toString().split('\0').filter(Boolean) : walk()
for (const name of files) {
  assert.ok(!name.split('/').some(part => ignored.has(part) || /^\.env/.test(part)),name)
  if (name.endsWith('.png')) continue
  const src = read(name)
  assert.doesNotMatch(src, /-----BEGIN (?:OPENSSH |RSA )?PRIVATE KEY-----|gh[pousr]_[\w]{28,}|github_pat_[\w]{60,}|sk-[a-zA-Z0-9_-]{40,}|[A-Z]:[\\/]Users[\\/][^\s/\\]+/i, name)
  if (name.endsWith('.md')) {
    for (const [, link] of src.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith('https://') || link.startsWith('#')) continue
      const file = join(root, name, '..', link.split('#')[0])
      assert.ok(existsSync(file), name + ' -> ' + link)
    }
  }
}
console.log('[PASS] A05 local document links, no tracked output trees or common secret patterns')
