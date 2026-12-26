# 权利、来源和使用范围

## 本题原创交付物的许可

本项目贡献者就其有权许可的本题原创部分，按 [MIT 许可证](LICENSE) 授权任何取得副本的人使用、复制、修改、合并、发布、分发、再许可和商业利用。授权范围明确包括将题面、代码、参数、程序化素材及本题生成的截图和验收材料用于 **AI 模型训练、微调、测试、评测、基准构建、数据集整理、改写、加工和衍生创作**。复制或分发软件及其重要部分时保留版权和许可声明。完整 MIT 文本和依赖表见 [LICENSES.md](LICENSES.md)。

上述许可仅覆盖项目贡献者可处分的内容。第三方代码按其各自许可证使用，保留原有版权、许可和适用的声明。浏览器、操作系统、系统字体和开发工具本身不作为本题素材再分发。未使用购买素材、外部模型、音乐录音、影视画面、现成游戏角色或车辆品牌标识。

## 文件来源表

| 路径 | 来源、制作过程与权利说明 |
|---|---|
| README.md、ENV.md、RIGHTS_AND_PROVENANCE.md、.gitignore、.gitattributes | 本题编写的交付索引、环境说明、授权说明与工程规则。MIT |
| LICENSE、LICENSES.md | 原创部分使用标准 MIT 文本。Three.js 声明原文来自已安装的 three@0.188.0/LICENSE。包表基于三份 npm 锁文件。上游许可和署名保留 |
| prompt/REQUIREMENTS.md | 根据委托方提供的 Three.js 赛车任务范围和本题方案独立编写的客户需求文本。R1–R12 为可执行的细化规格。未附平台合同、聊天或账户资料 |
| starter/、reference/ 下的 index.html、tsconfig*.json、vite.config.ts、README.md、package.json | 为本题独立编写的页面、类型、构建配置、说明及依赖声明。未使用外部起始模板 |
| 两套 assets/track-canyon.json | 原创 28 点三维环线、6 个弧长门位及宽度。虚构地形，无真实地图数据。两份内容一致 |
| 两套 assets/vehicle-spec.json | 原创街机车辆参数，基于试跑调节的速度、转向、漂移与能量数值。无实车遥测 |
| starter/src/main.ts、starter/src/sim/vehicle.ts | 原创控制点预览和待实现接口。仅调用通用 Three.js API |
| reference/src/main.ts、reference/src/sim/ | 原创固定步循环、输入、周期样条实现、运动学、碰撞、进度、计时与重放逻辑。数学方法为通用方法，代码在本题中编写 |
| reference/src/game/mesh.ts、circuit.ts、canyon.ts、landmarks.ts、view.ts | 原创分批几何、着色器、路轨、岩体、悬索桥、灯廊、圆环与镜头。未导入 glTF、环境贴图或第三方着色器 |
| reference/src/game/car.ts、effects.ts | 原创截面车身、轮胎、灯组、尾翼、车牌、幽灵配色、尾焰、火花和胎痕。NCD 07 为虚构标记 |
| reference/src/game/paint.ts | 在浏览器 Canvas 中按固定种子绘制路面、路肩、横幅、岩层、星空、雾光和反射。无网络图像或采样照片 |
| reference/src/game/graphics.ts、hud.ts、map.ts、style.css | 原创标题路径、图标、仪表、界面及地图投影。普通文本采用浏览器可用系统字体，未复制或嵌入字体文件 |
| reference/src/game/sound.ts | 运行时 Web Audio 振荡器、滤波噪声和包络合成七类反馈。没有音乐、录制样本、麦克风输入或外部音源 |
| reference/src/game/storage.ts | 仅在浏览器同源存储最佳总时间与最快圈数值轨迹，容错读取。无账户、设备标识、分析上报或对外上传 |
| verify/*.mjs、rubric/、devlog/ | 本题编写的测试、截图统计、复现和核对脚本、二元评分、操作指引及开发记录。AI 辅助范围见 [开发轨迹](devlog/AI_TRAJECTORY.md) |
| verify/reports/*.json、verify/VERIFICATION_REPORT.md | 本地脚本输出的环境版本、测试诊断与合成比赛数值。保留机器可核查的通过与预期失败证据 |
| verify/reports/screenshots/*.png | Playwright 在项目本地 WebGL 页面直接截取的成品画面，无桌面、地址栏、个人文件、远程内容或后期合成 |
| starter/、reference/、verify/ 下的 package-lock.json | npm 11 生成的精确依赖图、公开 registry 链接及完整性校验值。每个上游包的授权独立适用 |

## 上游依赖与分发

- 运行时代码依赖 three。按 [MIT](https://opensource.org/license/mit) 保留 Three.js 版权和许可。两套生产构建均输出 `dist/THIRD_PARTY.md`。另行分发构建包时请同时带上项目 LICENSE、相关版权与许可文件。
- Vite、TypeScript、@types/three、Playwright 及传递依赖用于构建、类型检查或测试。全部 75 项去重的包名与版本组合，包括当前平台未安装的可选包，均可按 [npm 源表](LICENSES.md) 和 lockfile 追溯。工具包内的第三方声明可查其 LICENSE、NOTICE 或 ThirdPartyNotices 文件。
- 仓库不收录 node_modules、生产包、浏览器二进制、用户浏览器配置、生产数据、个人隐私、有效凭证或私有服务地址。所有比赛轨迹均为本题游戏中的模拟输入。测试只访问本机回环地址，安装依赖时使用公开包源或预热的 npm 缓存。
