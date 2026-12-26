import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const { values } = parseArgs({ options: { record: {type:'boolean'}, offline: {type:'boolean'} } })
const windows = process.platform === 'win32'
const records = []
const readReport = async name => JSON.parse(await readFile(join(root, 'verify/reports/' + name + '_report.json'), 'utf8'))
const empty = ['reference','starter','verify'].every(folder =>
  ['node_modules','dist','dist-sim'].every(sub => !existsSync(join(root, folder, sub))))

// No shell interpolation of user input. All executable names/arguments below are fixed.
async function run(dir, program, args, expected = 0) {
  const isNpmCmd = windows && program === 'npm'
  const exe = isNpmCmd ? process.env.ComSpec || 'cmd.exe' : program === 'node' ? process.execPath : program
  const params = isNpmCmd ? ['/d','/c','npm',...args] : args
  const label = [program,...args.map(arg => arg.includes(' ') ? '"' + arg + '"' : arg)].join(' ')
  console.log('\n[' + dir + '] ' + label)
  const proc = spawn(exe, params, {cwd:join(root,dir), windowsHide:true, stdio:['ignore','pipe','pipe']})
  const chunks = []
  const collect = chunk => {
    chunks.push(chunk)
    process.stdout.write(chunk)
  }
  proc.stdout.on('data', collect)
  proc.stderr.on('data', collect)
  const code = await new Promise((res,rej) => {
    proc.once('error',rej)
    proc.once('close',res)
  })
  const raw = Buffer.concat(chunks).toString('utf8').replaceAll('\r\n','\n')
  records.push({dir, label, raw, code, expected})
  console.log('[exit ' + code + ', expected ' + expected + ']')
  assert.equal(code, expected, dir + ' / ' + label + ' exit status')
  return raw
}

async function writeLog() {
  const ref = await readReport('ref')
  const start = await readReport('starter')
  const get = id => ref.assertions.find(q => q.id === id).data
  const intro = [
    '# 本机验证实录', '',
    '本次运行由根目录的 `node verify/reproduce.mjs --record' + (values.offline ? ' --offline' : '') +
      '` 采集。下列目录均相对本次检出的根目录，按执行顺序列出所有子命令、完整标准输出和标准错误、实际退出码及预期码。仅将换行规范化为 LF。空代码块表示该命令无输出。',
    '',
    '- 运行前两套应用及验收目录均无依赖树、生产包和仿真输出的检查结果为 **' + (empty ? '是' : '否') + '**。',
    '- 环境与源版本见开头的实测命令。报告和截图是检出后生成的证据，源版本号对应生成证据所使用的工程。',
    '- 浏览器为 ' + ref.browser + '。渲染器为 ' + get('E00').renderer + '。',
    '- 浏览器参数为 `' + ref.flags.join(' ') + '`。时间戳使用 UTC，主流程的模拟时间由 Playwright 控制，E19 采用真实时钟。',
    '- 参考工程 **' + ref.status + '**。共 ' + ref.assertions.length + ' 项，三圈用时 ' +
      get('E15').total.toFixed(3) + ' s，最佳圈 ' + get('E16').best.toFixed(3) + ' s。位移 ' +
      get('E05').distance.toFixed(2) + ' m，画面变化率 ' + (get('E06').changedAtLeast8 * 100).toFixed(2) + '%。',
    '- 起始工程 **' + start.status + '**。仅 E01 未通过，退出 1 符合预期。两次运行都没有控制台错误、页面异常或外域请求。',
    '',
    '完整数值、浏览器版本、截图摘要和起止时间见 [正例 JSON](reports/ref_report.json) 与 [负例 JSON](reports/starter_report.json)。',
    '',
    '## 原始终端输出','',
  ]
  const blocks = records.flatMap(({dir,label,raw,code,expected},i) => [
    '### ' + String(i + 1).padStart(2,'0') + ' · ' + dir, '',
    '~~~text', '$ ' + label, raw.endsWith('\n') ? raw.slice(0,-1) : raw, '~~~', '',
    '退出码 `' + code + '`，预期 `' + expected + '`。', '',
  ])
  await writeFile(join(root,'verify/VERIFICATION_REPORT.md'), [...intro,...blocks].join('\n'))
}

await run('.', 'node', ['-v'])
await run('.', 'npm', ['-v'])
await run('.', 'node', ['-p', "[require('os').version(),require('os').release(),process.arch].join(' ')"])
if (existsSync(join(root,'.git'))) {
  await run('.', 'git', ['rev-parse','HEAD'])
  await run('.', 'git', ['status','--porcelain'])
}

const ci = values.offline ? ['ci','--offline','--no-audit'] : ['ci']
for (const app of ['reference','starter']) {
  await run(app,'npm',ci)
  await run(app,'npm',['run','build'])
}
await run('verify','npm',ci)
await run('verify','node',['--test','physics_sim.test.mjs'])
await run('verify','node',['run_e2e.mjs','--target','../reference','--out','reports/ref_report.json'])
await run('verify','node',['run_e2e.mjs','--target','../starter','--out','reports/starter_report.json'],1)
const base = await readReport('starter')
assert.equal(base.status,'FAIL')
assert.deepEqual(base.assertions.filter(a => a.status === 'FAIL').map(a => a.id), ['E01'])
if (values.record) await writeLog()
await run('verify','node',['check_package.mjs'])
if (values.record) await writeLog()
console.log('\nAll positive checks passed and the starter failed at E01 as intended.')
