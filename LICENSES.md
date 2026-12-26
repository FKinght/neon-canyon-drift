# 许可证与 npm 依赖清单

## 原创部分 · MIT

本项目原创源代码、题面、参数、图形设计、程序化素材与验收文件采用 MIT。另见 [LICENSE](LICENSE) 和 [权利与来源说明](RIGHTS_AND_PROVENANCE.md)。

~~~text
The MIT License

Copyright (c) 2026 Neon Canyon Drift contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
~~~

## 随浏览器运行的 Three.js

两份游戏工程都使用 three@0.188.0。以下是安装包 three/LICENSE 原文，构建结果另附 dist/THIRD_PARTY.md。

~~~text
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
~~~

## 锁定的直接及传递依赖

按包名和确切版本合并三份 lockfile v3，共 75 项，含当前机器不会安装的跨平台可选依赖。表中来源指向 npm 公共 registry 的实际压缩包，各锁文件另载完整性摘要。开发工具的内嵌代码遵循包内 LICENSE、NOTICE 及第三方声明。仓库不分发 node_modules 或浏览器二进制。

授权文本可查阅 [MIT](https://opensource.org/license/mit)、[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)、[ISC](https://spdx.org/licenses/ISC.html) 和 [BSD-3-Clause](https://spdx.org/licenses/BSD-3-Clause.html)。

| npm 包 | 锁定版本 | SPDX | 使用目录 | 来源 |
|---|---|---|---|---|
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 | starter / reference | [npm](https://registry.npmjs.org/@dimforge/rapier3d-compat/-/rapier3d-compat-0.21.0.tgz) |
| @esbuild/aix-ppc64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/aix-ppc64/-/aix-ppc64-0.28.2.tgz) |
| @esbuild/android-arm | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/android-arm/-/android-arm-0.28.2.tgz) |
| @esbuild/android-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/android-arm64/-/android-arm64-0.28.2.tgz) |
| @esbuild/android-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/android-x64/-/android-x64-0.28.2.tgz) |
| @esbuild/darwin-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/darwin-arm64/-/darwin-arm64-0.28.2.tgz) |
| @esbuild/darwin-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/darwin-x64/-/darwin-x64-0.28.2.tgz) |
| @esbuild/freebsd-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/freebsd-arm64/-/freebsd-arm64-0.28.2.tgz) |
| @esbuild/freebsd-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/freebsd-x64/-/freebsd-x64-0.28.2.tgz) |
| @esbuild/linux-arm | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-arm/-/linux-arm-0.28.2.tgz) |
| @esbuild/linux-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-arm64/-/linux-arm64-0.28.2.tgz) |
| @esbuild/linux-ia32 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-ia32/-/linux-ia32-0.28.2.tgz) |
| @esbuild/linux-loong64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-loong64/-/linux-loong64-0.28.2.tgz) |
| @esbuild/linux-mips64el | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-mips64el/-/linux-mips64el-0.28.2.tgz) |
| @esbuild/linux-ppc64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-ppc64/-/linux-ppc64-0.28.2.tgz) |
| @esbuild/linux-riscv64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-riscv64/-/linux-riscv64-0.28.2.tgz) |
| @esbuild/linux-s390x | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-s390x/-/linux-s390x-0.28.2.tgz) |
| @esbuild/linux-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/linux-x64/-/linux-x64-0.28.2.tgz) |
| @esbuild/netbsd-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/netbsd-arm64/-/netbsd-arm64-0.28.2.tgz) |
| @esbuild/netbsd-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/netbsd-x64/-/netbsd-x64-0.28.2.tgz) |
| @esbuild/openbsd-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/openbsd-arm64/-/openbsd-arm64-0.28.2.tgz) |
| @esbuild/openbsd-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/openbsd-x64/-/openbsd-x64-0.28.2.tgz) |
| @esbuild/openharmony-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/openharmony-arm64/-/openharmony-arm64-0.28.2.tgz) |
| @esbuild/sunos-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/sunos-x64/-/sunos-x64-0.28.2.tgz) |
| @esbuild/win32-arm64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/win32-arm64/-/win32-arm64-0.28.2.tgz) |
| @esbuild/win32-ia32 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/win32-ia32/-/win32-ia32-0.28.2.tgz) |
| @esbuild/win32-x64 | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/@esbuild/win32-x64/-/win32-x64-0.28.2.tgz) |
| @rollup/rollup-android-arm-eabi | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-android-arm-eabi/-/rollup-android-arm-eabi-4.71.1.tgz) |
| @rollup/rollup-android-arm64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-android-arm64/-/rollup-android-arm64-4.71.1.tgz) |
| @rollup/rollup-android-x64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-android-x64/-/rollup-android-x64-4.71.1.tgz) |
| @rollup/rollup-darwin-arm64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-darwin-arm64/-/rollup-darwin-arm64-4.71.1.tgz) |
| @rollup/rollup-darwin-x64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-darwin-x64/-/rollup-darwin-x64-4.71.1.tgz) |
| @rollup/rollup-freebsd-arm64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-freebsd-arm64/-/rollup-freebsd-arm64-4.71.1.tgz) |
| @rollup/rollup-freebsd-x64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-freebsd-x64/-/rollup-freebsd-x64-4.71.1.tgz) |
| @rollup/rollup-linux-arm-gnueabihf | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-arm-gnueabihf/-/rollup-linux-arm-gnueabihf-4.71.1.tgz) |
| @rollup/rollup-linux-arm-musleabihf | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-arm-musleabihf/-/rollup-linux-arm-musleabihf-4.71.1.tgz) |
| @rollup/rollup-linux-arm64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-arm64-gnu/-/rollup-linux-arm64-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-arm64-musl | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-arm64-musl/-/rollup-linux-arm64-musl-4.71.1.tgz) |
| @rollup/rollup-linux-loong64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-loong64-gnu/-/rollup-linux-loong64-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-loong64-musl | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-loong64-musl/-/rollup-linux-loong64-musl-4.71.1.tgz) |
| @rollup/rollup-linux-ppc64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-ppc64-gnu/-/rollup-linux-ppc64-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-ppc64-musl | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-ppc64-musl/-/rollup-linux-ppc64-musl-4.71.1.tgz) |
| @rollup/rollup-linux-riscv64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-riscv64-gnu/-/rollup-linux-riscv64-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-riscv64-musl | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-riscv64-musl/-/rollup-linux-riscv64-musl-4.71.1.tgz) |
| @rollup/rollup-linux-s390x-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-s390x-gnu/-/rollup-linux-s390x-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-x64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-x64-gnu/-/rollup-linux-x64-gnu-4.71.1.tgz) |
| @rollup/rollup-linux-x64-musl | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-linux-x64-musl/-/rollup-linux-x64-musl-4.71.1.tgz) |
| @rollup/rollup-openbsd-x64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-openbsd-x64/-/rollup-openbsd-x64-4.71.1.tgz) |
| @rollup/rollup-openharmony-arm64 | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-openharmony-arm64/-/rollup-openharmony-arm64-4.71.1.tgz) |
| @rollup/rollup-win32-arm64-msvc | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-win32-arm64-msvc/-/rollup-win32-arm64-msvc-4.71.1.tgz) |
| @rollup/rollup-win32-ia32-msvc | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-win32-ia32-msvc/-/rollup-win32-ia32-msvc-4.71.1.tgz) |
| @rollup/rollup-win32-x64-gnu | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-win32-x64-gnu/-/rollup-win32-x64-gnu-4.71.1.tgz) |
| @rollup/rollup-win32-x64-msvc | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/@rollup/rollup-win32-x64-msvc/-/rollup-win32-x64-msvc-4.71.1.tgz) |
| @tweenjs/tween.js | 23.1.3 | MIT | starter / reference | [npm](https://registry.npmjs.org/@tweenjs/tween.js/-/tween.js-23.1.3.tgz) |
| @types/estree | 1.0.11 | MIT | starter / reference | [npm](https://registry.npmjs.org/@types/estree/-/estree-1.0.11.tgz) |
| @types/stats.js | 0.17.4 | MIT | starter / reference | [npm](https://registry.npmjs.org/@types/stats.js/-/stats.js-0.17.4.tgz) |
| @types/three | 0.188.0 | MIT | starter / reference | [npm](https://registry.npmjs.org/@types/three/-/three-0.188.0.tgz) |
| @types/webxr | 0.5.24 | MIT | starter / reference | [npm](https://registry.npmjs.org/@types/webxr/-/webxr-0.5.24.tgz) |
| esbuild | 0.28.2 | MIT | starter / reference | [npm](https://registry.npmjs.org/esbuild/-/esbuild-0.28.2.tgz) |
| fdir | 6.5.0 | MIT | starter / reference | [npm](https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz) |
| fflate | 0.8.4 | MIT | starter / reference | [npm](https://registry.npmjs.org/fflate/-/fflate-0.8.4.tgz) |
| fsevents | 2.3.3 | MIT | starter / reference | [npm](https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz) |
| meshoptimizer | 1.1.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/meshoptimizer/-/meshoptimizer-1.1.1.tgz) |
| nanoid | 3.3.20 | MIT | starter / reference | [npm](https://registry.npmjs.org/nanoid/-/nanoid-3.3.20.tgz) |
| picocolors | 1.1.1 | ISC | starter / reference | [npm](https://registry.npmjs.org/picocolors/-/picocolors-1.1.1.tgz) |
| picomatch | 4.0.7 | MIT | starter / reference | [npm](https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz) |
| playwright | 1.66.1 | Apache-2.0 | verify | [npm](https://registry.npmjs.org/playwright/-/playwright-1.66.1.tgz) |
| playwright-core | 1.66.1 | Apache-2.0 | verify | [npm](https://registry.npmjs.org/playwright-core/-/playwright-core-1.66.1.tgz) |
| postcss | 8.5.35 | MIT | starter / reference | [npm](https://registry.npmjs.org/postcss/-/postcss-8.5.35.tgz) |
| rollup | 4.71.1 | MIT | starter / reference | [npm](https://registry.npmjs.org/rollup/-/rollup-4.71.1.tgz) |
| source-map-js | 1.3.0 | BSD-3-Clause | starter / reference | [npm](https://registry.npmjs.org/source-map-js/-/source-map-js-1.3.0.tgz) |
| three | 0.188.0 | MIT | starter / reference | [npm](https://registry.npmjs.org/three/-/three-0.188.0.tgz) |
| tinyglobby | 0.2.17 | MIT | starter / reference | [npm](https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz) |
| typescript | 5.9.3 | Apache-2.0 | starter / reference | [npm](https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz) |
| vite | 7.3.8 | MIT | starter / reference | [npm](https://registry.npmjs.org/vite/-/vite-7.3.8.tgz) |
