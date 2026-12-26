# 本机验证实录

本次运行由根目录的 `node verify/reproduce.mjs --record` 采集。下列目录均相对本次检出的根目录，按执行顺序列出所有子命令、完整标准输出和标准错误、实际退出码及预期码。仅将换行规范化为 LF。空代码块表示该命令无输出。

- 运行前两套应用及验收目录均无依赖树、生产包和仿真输出的检查结果为 **是**。
- 环境与源版本见开头的实测命令。报告和截图是检出后生成的证据，源版本号对应生成证据所使用的工程。
- 浏览器为 Chrome 159.0.8154.113。渲染器为 ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)。
- 浏览器参数为 `--use-gl=angle --use-angle=swiftshader --enable-webgl --enable-unsafe-swiftshader --ignore-gpu-blocklist --disable-background-timer-throttling`。时间戳使用 UTC，主流程的模拟时间由 Playwright 控制，E19 采用真实时钟。
- 参考工程 **PASS**。共 22 项，三圈用时 139.033 s，最佳圈 40.850 s。位移 58.58 m，画面变化率 48.46%。
- 起始工程 **FAIL**。仅 E01 未通过，退出 1 符合预期。两次运行都没有控制台错误、页面异常或外域请求。

完整数值、浏览器版本、截图摘要和起止时间见 [正例 JSON](reports/ref_report.json) 与 [负例 JSON](reports/starter_report.json)。

## 原始终端输出

### 01 · .

~~~text
$ node -v
v24.22.1
~~~

退出码 `0`，预期 `0`。

### 02 · .

~~~text
$ npm -v
11.19.1
~~~

退出码 `0`，预期 `0`。

### 03 · .

~~~text
$ node -p "[require('os').version(),require('os').release(),process.arch].join(' ')"
Windows 10 Pro 10.0.19045 x64
~~~

退出码 `0`，预期 `0`。

### 04 · .

~~~text
$ git rev-parse HEAD
326da7225ff77412a537d75a31d32044101fb662
~~~

退出码 `0`，预期 `0`。

### 05 · .

~~~text
$ git status --porcelain

~~~

退出码 `0`，预期 `0`。

### 06 · reference

~~~text
$ npm ci

added 23 packages, and audited 24 packages in 3s

5 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
~~~

退出码 `0`，预期 `0`。

### 07 · reference

~~~text
$ npm run build

> neon-canyon-reference@1.0.0 build
> tsc --noEmit && tsc -p tsconfig.sim.json && vite build

[36mvite v7.3.8 [32mbuilding client environment for production...[36m[39m
transforming...
[32m✓[39m 23 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/[22m[32mindex.html                   [39m[1m[2m  0.76 kB[22m[1m[22m[2m │ gzip:  0.47 kB[22m
[2mdist/[22m[32mTHIRD_PARTY.md               [39m[1m[2m  1.19 kB[22m[1m[22m
[2mdist/[22m[35massets/index-CV4kvgI2.css    [39m[1m[2m 10.29 kB[22m[1m[22m[2m │ gzip:  3.43 kB[22m
[2mdist/[22m[36massets/index-BjDQWqjA.js     [39m[1m[2m 57.17 kB[22m[1m[22m[2m │ gzip: 23.87 kB[22m
[2mdist/[22m[36massets/geometry-wmuSOEAm.js  [39m[1m[2m166.83 kB[22m[1m[22m[2m │ gzip: 44.80 kB[22m
[2mdist/[22m[36massets/renderer-BZoPkZKT.js  [39m[1m[2m366.56 kB[22m[1m[22m[2m │ gzip: 89.12 kB[22m
[32m✓ built in 907ms[39m
~~~

退出码 `0`，预期 `0`。

### 08 · starter

~~~text
$ npm ci

added 23 packages, and audited 24 packages in 2s

5 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
~~~

退出码 `0`，预期 `0`。

### 09 · starter

~~~text
$ npm run build

> neon-canyon-starter@1.0.0 build
> tsc --noEmit && vite build

[36mvite v7.3.8 [32mbuilding client environment for production...[36m[39m
transforming...
[32m✓[39m 8 modules transformed.
rendering chunks...
computing gzip size...
[2mdist/[22m[32mindex.html                   [39m[1m[2m  0.96 kB[22m[1m[22m[2m │ gzip:  0.64 kB[22m
[2mdist/[22m[32mTHIRD_PARTY.md               [39m[1m[2m  1.19 kB[22m[1m[22m
[2mdist/[22m[36massets/index-BLrbzsqc.js     [39m[1m[2m  1.13 kB[22m[1m[22m[2m │ gzip:  0.71 kB[22m
[2mdist/[22m[36massets/geometry-DbLPMNAz.js  [39m[1m[2m168.29 kB[22m[1m[22m[2m │ gzip: 44.84 kB[22m
[2mdist/[22m[36massets/renderer-CRm-mzQq.js  [39m[1m[2m366.56 kB[22m[1m[22m[2m │ gzip: 89.12 kB[22m
[32m✓ built in 837ms[39m
~~~

退出码 `0`，预期 `0`。

### 10 · verify

~~~text
$ npm ci

added 2 packages, and audited 3 packages in 1s

found 0 vulnerabilities
~~~

退出码 `0`，预期 `0`。

### 11 · verify

~~~text
$ node --test physics_sim.test.mjs
✔ P01 starter and reference share exact circuit, controls and SI units (2.4952ms)
✔ P02 periodic 3D arc length, continuous seam, bounded grade and turning radius (6.2273ms)
ℹ length 2537.96 m, elevation span 25.06 m, min radius 49.56 m
✔ P03 no XZ crossings, either rail or centreline, with >32 m nonlocal clearance (39.0102ms)
ℹ minimum gap for samples >40 m apart by arc 41.17 m
✔ P04 menu and all 180 countdown ticks reject a false start (0.873ms)
✔ P05 speed grows monotonically to cap, steering tap fades with speed (0.9682ms)
✔ P06 braking precedes reverse, reverse is capped, throttle recovers (0.6804ms)
✔ P07 drift requires speed and steering, increases yaw and decays on release (0.8717ms)
✔ P08 boost spends fuel, increases acceleration and top speed, ends at zero (0.5231ms)
✔ P09 either guardrail constrains rotated footprint, slows once and allows escape (1.6935ms)
✔ P10 first gate awards exactly once, reversing over it cannot farm energy (0.8384ms)
✔ P11 out-of-order and reverse crossings are rejected at all six gates (0.3461ms)
✔ P12 pause freezes every observable field, reset returns to last valid CP with penalty (2.0731ms)
✔ P13 keyboard-like steering, 18 ordered gates, three timed laps and frozen finish (6.8382ms)
ℹ splits 41.273 / 38.687 / 38.717 s, total 118.677 s, max offset 4.61 m
✔ P14 fastest lap keeps a monotonic, interpolatable ghost, isolated from snapshots (5.5733ms)
ℹ 389 samples, best 38.687 s
✔ P15 two complete drives produce identical snapshots, splits and ghost samples (6.8644ms)
✔ P16 reset gap never interpolates a ghost through the track; a slower lap cannot overwrite it (5.5498ms)
✔ P17 mixed forward, reverse and boost inputs on the full circuit stay finite and bounded (16.1821ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 197.7912
~~~

退出码 `0`，预期 `0`。

### 12 · verify

~~~text
$ node run_e2e.mjs --target ../reference --out reports/ref_report.json
Testing reference with Chrome 159.0.8154.113
[PASS] E00 WebGL2 canvas is mounted
[PASS] E01 read-only getState() and interactive menu
[PASS] E02 nonblack, detailed WebGL frame and unique DOM ids
[PASS] E03 M mute/unmute and Q high quality
[PASS] E04 3-2-1-GO locks held throttle until racing
[PASS] E05 W moves >50 m, live km/h and increasing HUD timers, route and badges
[PASS] E06 detailed racing pixels and motion between rendered frames
[PASS] E07 Shift+D builds slip and charge; drift badge shown
[PASS] E08 Space accelerates, spends fuel, widens FOV and shows both badges
[PASS] E09 rail impact slows car, confines body and camera
[PASS] E10 R resets to CP0 without awarding progress
[PASS] E11 Esc truly freezes time, pose, energy, inputs and R
[PASS] E12 Esc resumes racing and ArrowUp moves
[PASS] E13 CP1 bonus, CP2 target and reset preserve progress
[PASS] E14 ArrowDown reverses with warning and no extra checkpoint
[PASS] E15 three driven laps, ordered gates, safe camera and finish splits
[PASS] E16 visible 3D ghost, map legend and fastest split selected
[PASS] E17 Enter restarts a new countdown without erasing records
[PASS] E18 persistent PB and replay survive reload
[PASS] E19 wall-clock Enter/W run with audio and storage denied; DPR 3 clamped
[PASS] E20 four high-resolution PNGs
[PASS] E21 zero console.error, pageerror and external requests
PASS 22/22 checks passed, 4 screenshots, reports/ref_report.json
~~~

退出码 `0`，预期 `0`。

### 13 · verify

~~~text
$ node run_e2e.mjs --target ../starter --out reports/starter_report.json
Testing starter with Chrome 159.0.8154.113
[PASS] E00 WebGL2 canvas is mounted
Stopped: E01 read-only getState() and interactive menu
[FAIL] E01 read-only getState() and interactive menu
[PASS] E21 zero console.error, pageerror and external requests
FAIL 2/3 checks passed, 0 screenshots, reports/starter_report.json
~~~

退出码 `1`，预期 `1`。

### 14 · verify

~~~text
$ node check_package.mjs
[PASS] A01 required files, both projects and byte-identical assets
[PASS] A02 MIT and 75 locked package versions with SPDX, source and integrity
[PASS] A03 12 requirements, 25 binary items, 100 points and 39 executable IDs
[PASS] A04 reference PASS, starter fails only E01, all four PNG hashes and dimensions match
[PASS] A05 local document links, no tracked output trees or common secret patterns
~~~

退出码 `0`，预期 `0`。
