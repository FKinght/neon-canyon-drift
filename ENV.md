# 运行与复现环境

## 基线

| 组成 | 建议与本机实测 |
|---|---|
| Node.js / npm | 本机 v24.22.1 / 11.19.1，建议 Node 24 LTS、npm 11，三个 lockfileVersion 均为 3 |
| 引擎范围 | package.json 声明 `^20.19.0 \|\| >=22.12.0`，交付复测用上述 Node 24 |
| 参考和起点 | three 0.188.0、@types/three 0.188.0、TypeScript 5.9.3、Vite 7.3.8 |
| 浏览器驱动 | playwright 与 playwright-core 1.66.1 |
| 桌面测试 | Windows 10 x64，Chrome 159.0.8154.113，详见 [复测记录](verify/VERIFICATION_REPORT.md) |
| 显示 | WebGL2，建议 1280×720 或更大。实机截图 1600×900，另测 1024×768 与 430×932 窗口。需实体或可模拟键盘 |
| 其他 | 无账户、外部游戏服务、CDN、付费资产、密钥或全局 Vite。音频需要点击或按键激活 |

## 从空目录检出后

在仓库根目录执行 `node verify/reproduce.mjs`。首次准备依赖需要 npm 公共 registry 或预先填充的本机缓存。脚本用各子目录自己的锁文件执行 [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/)，会重建相应的 node_modules。根目录没有要安装的包。

若无系统 Chrome 或 Edge，请先在联网环境进入 `verify/` 安装驱动与浏览器。

~~~sh
npm ci
npx playwright install chromium
~~~

Linux 缺少浏览器系统库时，先按 [Playwright 浏览器安装说明](https://playwright.dev/docs/browsers) 准备系统依赖。可将环境变量 `BROWSER_PATH` 指向兼容的本机 Chrome、Edge 或 Chromium 可执行文件，显式设置时只试该路径。自动选择依次尝试 Chrome、Edge、Playwright Chromium，最后尝试常见 Linux 系统 Chromium 路径。每次启动先检查 WebGL2，失败关闭后尝试下一项。浏览器安装文件和用户配置不随项目分发。

## 生产预览

~~~sh
cd reference
npm ci
npm run build
npm run preview
~~~

从浏览器打开输出的 `http://127.0.0.1:端口/`。起点只需将目录替换为 `starter`。不要直接双击 dist/index.html，ES 模块由本机 HTTP 服务提供。生产资源使用相对路径。键盘输入与成绩均在本地，浏览器清除站点数据会清空成绩。文件通过 [Vite 生产构建](https://vite.dev/guide/build.html) 生成，可从源码重建。

## 无独显与自动化

`verify/browser.mjs` 直接加载目标工程的 Vite preview，绑定 127.0.0.1 临时端口，使用独立无头浏览器并在 finally 中关闭浏览器与 HTTP 服务。无需另开开发服务器。测试专用 Chromium 参数如下。

~~~text
--use-gl=angle --use-angle=swiftshader --enable-webgl --enable-unsafe-swiftshader --ignore-gpu-blocklist --disable-background-timer-throttling
~~~

这些开关仅用于本机测试页面。测试拦截并拒绝页面发出的外域 HTTP 请求。主流程用 [Playwright Clock](https://playwright.dev/docs/clock) 控制渲染时序并驱动真实键鼠。首段截图固定高清，长程驾驶切到 640×360 以减轻软件光栅化开销。另一页面保持真实时间、设备像素比 3，验证实际渲染比 ≤2 与音频、存储降级。不同 CPU 的运行时长和帧数可能不同，物理验收以固定步数和阈值为准。

成品自动档持续检测慢帧，在连续负载偏高时限制绘制像素数，HUD 仍按窗口尺寸排版。按 Q 可选择高清档。所有档位均不超过 2 倍渲染像素比。没有 WebGL2 上下文的浏览器无法运行该 3D 场景。

## 离线复测

1. 在同平台、同架构、同一 npm 缓存环境先执行一次 `node verify/reproduce.mjs`，确保三个目录需要的压缩包、原生可选依赖及浏览器已备齐。可用 `npm config get cache` 查看本机缓存目录。
2. 离线机器需预先准备相同环境和相应缓存。可用 `npm_config_cache` 指向已备妥的 npm 缓存。Playwright 使用预装浏览器或由 `PLAYWRIGHT_BROWSERS_PATH` 指定的兼容缓存。不能只复制依赖清单到一台完全空白的离线电脑。
3. 断开外网后在新副本执行 `node verify/reproduce.mjs --offline`。此模式安装使用 `npm ci --offline --no-audit`，测试仍需本机回环网络。缓存缺失时先联网补齐。只玩游戏还可在已构建的目录执行 `npm run preview`。
4. 要保留终端原文，在干净副本加 `--record`。该选项重写 `verify/VERIFICATION_REPORT.md`。任何正常正例失败、起点意外通过或起点因非 E01 故障中止，都会让总命令返回非零。

各脚本在 Windows CMD、PowerShell 7 和常见 POSIX shell 中均可作为独立命令运行。使用不支持 `&&` 的 shell 时按顺序分别执行两条子命令。本次实测范围以报告为准。
