# 起始工程 · 控制点预览

这是《霓虹峡谷漂移》的答题起点。页面将控制点投影到 Three.js 网格上，以青色折线连接，粉色点表示原始采样位置。可以修改后独立构建，未实现比赛逻辑。

## 运行

在本目录用 Node 24 和 npm 11 执行以下命令。完整环境见 [ENV](../ENV.md)。

~~~sh
npm ci
npm run build
npm run dev
~~~

打开终端打印的本机地址。`npm run preview` 可预览生产包。按 Ctrl+C 结束本地服务。

## 从这里开始

1. 阅读 [R1–R12](../prompt/REQUIREMENTS.md)。两份 `assets/*.json` 与参考工程字节相同，应保留其内容与单位。
2. 在 `src/sim/vehicle.ts` 中实现 `advance`。接口已经给出，`s` 为未取模的轨道累计弧长，`d` 右正左负，`heading` 与 `slip` 单位为 rad，单步 `DT = 1/60`。现有桩保持车辆静止。
3. 将 `src/main.ts` 的折线预览替换为平滑轨道、车辆模型、追尾相机、输入和 HUD。用纯逻辑层管理过门、三圈、记录与暂停。接口及观测元素约定见 [参考工程说明](../reference/README.md)。
4. 构建后从 `verify/` 运行 `node run_e2e.mjs --target ../starter --out reports/starter_report.json`。未改动基线应通过 E00，在 E01 因缺少菜单和只读比赛接口退出 1。服务或 WebGL 启动失败不能作为有效负例。

Node 物理套件验证的是 `reference/dist-sim`。如要验自己的实现，请单独复制题包，保留原基线作负例，并让答题工程按约定输出独立仿真模块。工程不引用兄弟目录的源文件。
