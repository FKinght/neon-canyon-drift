# 参考成品 · 霓虹峡谷漂移

单人三圈计时赛。每圈 2,537.96 m，共约 7.61 km。目标是保住速度，在出口利用氮气追上个人最佳幽灵车。

~~~sh
npm ci
npm run build
npm run preview
~~~

从本目录运行。打开终端所示的本机 HTTP 地址，点击“开始比赛”或按 Enter。开发时可用 `npm run dev`。运行不需要账户、密钥或游戏服务器。详见 [环境说明](../ENV.md) 和 [试玩指南](../rubric/AGENT_PLAYTEST.md)。

## 操作

| 输入 | 用途 |
|---|---|
| W / ↑、S / ↓ | 加速、制动到停后倒车 |
| A / ←、D / → | 向左、向右。高速时建议提前点按 |
| 左或右 Shift + 方向 | 达到 54 km/h 后漂移，松开回正 |
| 按住 Space | 氮气至少 2 点时喷射。松开或制动退出 |
| R | 比赛中回到最近有效门，静止居中，加时 2 秒 |
| Esc | 比赛暂停或继续。窗口失焦时自动暂停，恢复后重新按驾驶键 |
| M / Q | 切换声音 / 在自适应和高清之间切换。菜单与暂停页也可点击 |
| Enter | 发车或在结算页重新挑战 |

## 工程分层

- `assets/` 中世界 Y 轴向上，起步 −Z，右偏为正。速度用 m/s，角度用 rad。赛道节点为 [x,y,z]，门位为沿环弧长比例。
- `src/sim/track.ts` 以周期 Catmull–Rom 插值，按三维弧长重采样到约 0.5 m 的间隔。`sample(s,d)` 求位置、航向、坡度及曲率。几何回环使用取模距离，判圈保留有符号累计距离。
- `src/sim/vehicle.ts` 使用道路坐标。速度方向相对路面切线的角度与车身侧滑分开积分，曲率项补偿弯中内外线长度差。速度改变转向响应。护栏按车身投影限位，首次撞击与持续摩擦分别处理。
- `src/sim/race.ts` 只在前后两步正向跨过下一个绝对门位时发奖。计时使用整数物理步加罚时，跨线瞬间做亚步插值。每 6 步记录一个幽灵样本并补齐圈首、圈尾。复位处保持前一帧直到罚时结束。幽灵只参与绘制。
- `src/main.ts` 处理键盘与交互，累加帧时间，最多补算 0.25 s 避免后台恢复时跨过长距离。`src/game/view.ts` 在相邻步之间插值，复位时立即对齐相机。`effects.ts` 复用火花和胎痕缓冲区。
- `src/game/circuit.ts`、`canyon.ts`、`landmarks.ts` 和 `mesh.ts` 构建分段场景与材质。`paint.ts` 生成 Canvas 纹理。`car.ts` 生成车身、轮辐、灯组、尾焰和带深度预处理的透明幽灵。`graphics.ts`、`hud.ts`、`style.css`、`map.ts` 负责标题、仪表和实时小地图。
- `src/game/sound.ts` 在用户操作后启动 Web Audio。`storage.ts` 校验并保存同源键 `neon-canyon.NC-01.v1`。浏览器禁用持久化时，本次会话仍保留最佳值。切换主机名或端口会进入另一份存储。
- `npm run build` 先执行 `tsc --noEmit`，再使用 `tsconfig.sim.json` 在无 DOM 库环境生成 `dist-sim/*.js` 和声明文件，最后生成 `dist/`。两者都可以重新生成。仿真构建产物采用 ESM，不依赖 Three.js、浏览器或 DOM。

## R12 观测约定

浏览器控制台可读取 `window.__RACE_DEBUG__.getState()`。接口和顶层快照冻结，分圈数组为副本。调用不推进、不控制比赛。没有可写赛车对象或测试传送入口。

| 字段 | 意义 |
|---|---|
| phase, countdown, ticks | 五个阶段之一、剩余倒计时整数、比赛仿真步 |
| totalTime, lapTime, lap, laps, bestLap, bestTotal | 单位秒。lap 从 1 开始，laps 仅含完成分段，未产生最佳值时为 null |
| trackLength, distance, progress, nextCP, passed, lastGate, resets | 单圈长度、未取模有符号距离、圈内进度、目标门号、累计过门数、最后有效门的绝对距离、复位次数 |
| x, y, z, offset, roadHalfWidth | 世界中心位置、横向偏移及半宽，单位 m |
| speed, speedKmh, steering, heading, slip | 有符号速度、绝对车速 km/h、平滑舵量、相对切线角、车身侧滑角 |
| drift, nitro, boosting, collisions, impact | 漂移、0–100 能量、喷射、离散碰撞数、冲击余量 |
| fov, cameraOffset, cameraHeight | 垂直视场角 °、镜头所在路段的横移及离地高度 |
| ghostSamples, ghostDistance, ghostVisible | 最佳圈采样数、回放圈内位置或 null、3D 车影是否绘制 |
| muted, audio, highQuality, pixelRatio, frames, drawCalls, triangles | 静音、音频上下文状态、画质开关、渲染像素比、累计渲染帧、当前绘制调用和三角形数 |

同一套端到端测试还读取以下 DOM id。`race` 是 WebGL 主画布，`route` 是 480×480 地图。`start`、`resume`、`again` 是按钮。`countdown`、`time`、`split`、`best`、`lap`、`progress`、`nextCP`、`speed`、`charge`、`drift`、`nitro`、`notice`、`ghostKey` 组成比赛观察点。`result`、`splits` 的三行 div 和 `pb` 用于读取结算与个人纪录。`ui` 容纳 HTML 覆盖层，便于独立检查 3D 像素。
