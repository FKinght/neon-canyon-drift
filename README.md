# 霓虹峡谷漂移 · Neon Canyon Drift

**Three.js 赛车竞速开发题 · 中等难度 · ClawHunt #15244 / #06232**

在星空与霓虹路肩之间跑完三圈，挑战自己的最佳幽灵车。单圈约 2.54 km，6 个检查点，三圈共需 18 次有效过门。一个题包包含委托需求、独立起点、可玩成品和两种验收方式。无需登录或 API 密钥。

![霓虹峡谷漂移的实际游戏菜单，橙红色超跑停在霓虹峡谷公路上](verify/reports/screenshots/01_menu.png)

## 立即驾驶

使用 Node.js 24、npm 11 和支持 WebGL2 的桌面浏览器。在仓库根目录执行以下命令。

~~~sh
npm --prefix reference ci && npm --prefix reference run dev
~~~

打开终端打印的本地地址，按 **Enter** 发车。用 **WASD** 或方向键驾驶，超过 54 km/h 后按住 **Shift** 并打方向漂移。弯道出口松开方向，按住 **Space** 喷射。**R** 复位并加时 2 秒，**Esc** 暂停或继续，**M** 静音，**Q** 切换画质。

| 直道 | 漂移与氮气 | 暂停与目标门 |
|---|---|---|
| [![直道驾驶](verify/reports/screenshots/02_racing_straight.png)](verify/reports/screenshots/02_racing_straight.png) | [![漂移和喷射同时生效](verify/reports/screenshots/03_drift_nitro.png)](verify/reports/screenshots/03_drift_nitro.png) | [![暂停画面与检查点](verify/reports/screenshots/04_pause_or_hud.png)](verify/reports/screenshots/04_pause_or_hud.png) |

## 一键复现验收

先看 [环境与离线配置](ENV.md)。准备好 Chrome、Edge 或 Playwright Chromium 其中之一，在仓库根目录运行。

~~~sh
node verify/reproduce.mjs
~~~

脚本会在三个目录分别执行 `npm ci`，重建两套工程，执行 17 个物理测试、参考及起点 E2E 和 5 项交付核对。它会更新 `verify/reports/` 下的 JSON 和截图。只有**参考通过且起点在 E01 如期失败**，总命令才会退出 0。要保留提交中的证据，请在新检出的副本运行。加 `--record` 可重写完整终端记录，已缓存依赖可加 `--offline`。

| 验收内容 | 进入目录后执行 | 期望结果 |
|---|---|---|
| 1. 构建两套工程 | 在 `reference/` 和 `starter/` 各运行 `npm ci && npm run build` | 都退出 0 |
| 2. 确定性测试 | `verify/` 运行 `npm ci && node --test physics_sim.test.mjs` | 17/17，退出 0 |
| 3. 参考成品 | `verify/` 运行 `node run_e2e.mjs --target ../reference --out reports/ref_report.json` | 22/22，4 张实机图，退出 0 |
| 4. 起始基线 | `verify/` 运行 `node run_e2e.mjs --target ../starter --out reports/starter_report.json` | E00 通过、E01 失败、E21 通过，退出 1 |

[完整复测记录](verify/VERIFICATION_REPORT.md) · [成品报告](verify/reports/ref_report.json) · [基线报告](verify/reports/starter_report.json) · [Agent 试玩](rubric/AGENT_PLAYTEST.md) · [评分 JSON](rubric/RUBRIC.json) · [需求映射](rubric/TRACEABILITY_MATRIX.md)

只检查已提交的证据可执行 `node verify/check_package.mjs`。此命令使用 Node 内置模块，检查目录、许可证清单、编号映射、报告与 PNG 摘要，不安装依赖或启动游戏。

## 题包结构

~~~text
.
├── prompt/REQUIREMENTS.md           客户需求 R1–R12
├── starter/                         可构建的控制点预览与车辆接口桩
│   ├── assets/                      赛道和车辆 JSON
│   └── src/                         main.ts 与 sim/vehicle.ts
├── reference/                       完整三圈计时赛
│   ├── assets/                      与起点一致
│   └── src/
│       ├── sim/                     纯 TypeScript 赛道、运动、过门和幽灵
│       ├── game/                    Three.js 场景、车辆、视听与 HUD
│       └── main.ts                  控制、固定步长循环与只读观测
├── verify/
│   ├── reproduce.mjs                一键复测与可选原始日志采集
│   ├── physics_sim.test.mjs         P01–P17
│   ├── run_e2e.mjs                  E00–E21
│   ├── check_package.mjs            A01–A05
│   ├── VERIFICATION_REPORT.md       实测命令及原始输出
│   └── reports/                     正负例 JSON 与 screenshots/
├── rubric/                          试玩路线、25 项是非评分、映射表
├── devlog/                          设计迭代、AI 轨迹、试玩反馈
├── ENV.md                           安装、离线与无头配置
├── RIGHTS_AND_PROVENANCE.md         来源与用途授权
└── LICENSE、LICENSES.md              MIT 正文与锁定依赖清单
~~~

答题从 [原始需求](prompt/REQUIREMENTS.md) 和 [起始工程](starter/README.md) 开始。评测可直接使用 [参考工程](reference/README.md) 以及 [试玩指南](rubric/AGENT_PLAYTEST.md)。本仓库只包含这一道题。构建后的游戏可在本机 HTTP 服务上离线游玩，所有纹理、车模、赛道、界面图形与音效由代码生成。

原创部分采用 [MIT](LICENSE)。AI 模型训练、评测、改写与加工的明确许可见 [权利和来源](RIGHTS_AND_PROVENANCE.md)，第三方依赖见 [版本和许可清单](LICENSES.md)。
