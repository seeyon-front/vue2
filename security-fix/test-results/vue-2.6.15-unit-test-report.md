# Vue 2.6.15 全量单元测试报告

| 项目 | 内容 |
| --- | --- |
| 被测代码 | 基线 `65a333fc`（Vue 2.6.14）+ 安全补丁 CVE-2024-6783、CVE-2024-9506（提交 `6b5f0c25`、`511e4737`），版本号 2.6.15 |
| 测试范围 | `test/unit` 下全部单元测试：100 个 `*.spec.js` 文件，入口 `test/unit/index.js`（与 `npm run test:unit` / `npm run test:cover` 相同） |
| 执行时间 | 2026-12-09 20:41 ~ 21:05（GMT+8） |
| 运行环境 | Windows 11，Node v20.12.2，karma 3.1.4 + jasmine，webpack 4.28.4，ChromeHeadless 158 |
| 结论 | **1,330 个用例全部通过，0 失败，0 跳过；语句覆盖率 98.04%** |

## 1. 结果汇总

| 指标 | 结果 |
| --- | --- |
| 用例总数 | 1,330 |
| 通过 | **1,330** |
| 失败 | 0 |
| 跳过 / 挂起 | 0 |
| 执行耗时 | 12.8 秒（浏览器内执行时间，不含 webpack 打包与启动） |
| spec 文件 | 100 个，其中 99 个含用例；`modules/server-compiler/optimizer.spec.js` 是仓库原有的空文件（0 字节） |

用例构成：仓库原有 1,296 个 + 本次新增安全用例 34 个（`test/unit/security/`）。

一共跑了两次，结果一致：
1. **覆盖率运行**：使用与仓库 `test/unit/karma.cover.config.js` 相同的 istanbul 插桩配置，统计覆盖率；
2. **按文件分组运行**：用例集合不变，只是把每个 spec 文件包进一个以文件名命名的 describe，用来统计每个文件的用例数（第 3 节）。分组用的临时入口文件运行结束后已删除。

两次都是 `✔ 1330 tests completed`。

## 2. 按模块统计

| 模块（`test/unit/` 下） | spec 文件数 | 用例数 | 通过 | 失败 |
| --- | ---: | ---: | ---: | ---: |
| `features/component` 组件、插槽、keep-alive、异步组件 | 5 | 171 | 171 | 0 |
| `features/directives` 内置指令（v-bind / v-on / v-for / v-model …） | 21 | 275 | 275 | 0 |
| `features/filter` 过滤器 | 1 | 18 | 18 | 0 |
| `features/global-api` 全局 API | 8 | 46 | 46 | 0 |
| `features/instance` 实例属性与方法 | 6 | 53 | 53 | 0 |
| `features/options` 组件选项 | 24 | 221 | 221 | 0 |
| `features/transition` 过渡动画 | 3 | 58 | 58 | 0 |
| `features/` 根目录（debug、error-handling、ref） | 3 | 50 | 50 | 0 |
| `modules/compiler` 模板编译器（parser / optimizer / codegen） | 5 | 188 | 188 | 0 |
| `modules/observer` 响应式系统 | 4 | 42 | 42 | 0 |
| `modules/server-compiler` SSR 编译器 | 2 | 1 | 1 | 0 |
| `modules/sfc` 单文件组件解析 | 1 | 11 | 11 | 0 |
| `modules/util` 工具函数 | 2 | 6 | 6 | 0 |
| `modules/vdom` 虚拟 DOM 与 patch | 13 | 156 | 156 | 0 |
| `security` 安全用例（CVE-2024-6783、CVE-2024-9506，本次新增） | 2 | 34 | 34 | 0 |
| **合计** | **100** | **1,330** | **1,330** | **0** |

## 3. 按文件统计

| spec 文件 | 用例数 | 结果 |
| --- | ---: | --- |
| `features/component/component-async.spec.js` | 14 | ✔ 全部通过 |
| `features/component/component-keep-alive.spec.js` | 28 | ✔ 全部通过 |
| `features/component/component-scoped-slot.spec.js` | 64 | ✔ 全部通过 |
| `features/component/component-slot.spec.js` | 45 | ✔ 全部通过 |
| `features/component/component.spec.js` | 20 | ✔ 全部通过 |
| `features/debug.spec.js` | 6 | ✔ 全部通过 |
| `features/directives/bind.spec.js` | 30 | ✔ 全部通过 |
| `features/directives/class.spec.js` | 10 | ✔ 全部通过 |
| `features/directives/cloak.spec.js` | 1 | ✔ 全部通过 |
| `features/directives/for.spec.js` | 31 | ✔ 全部通过 |
| `features/directives/html.spec.js` | 5 | ✔ 全部通过 |
| `features/directives/if.spec.js` | 10 | ✔ 全部通过 |
| `features/directives/model-checkbox.spec.js` | 13 | ✔ 全部通过 |
| `features/directives/model-component.spec.js` | 7 | ✔ 全部通过 |
| `features/directives/model-dynamic.spec.js` | 6 | ✔ 全部通过 |
| `features/directives/model-file.spec.js` | 1 | ✔ 全部通过 |
| `features/directives/model-parse.spec.js` | 6 | ✔ 全部通过 |
| `features/directives/model-radio.spec.js` | 8 | ✔ 全部通过 |
| `features/directives/model-select.spec.js` | 22 | ✔ 全部通过 |
| `features/directives/model-text.spec.js` | 21 | ✔ 全部通过 |
| `features/directives/on.spec.js` | 52 | ✔ 全部通过 |
| `features/directives/once.spec.js` | 13 | ✔ 全部通过 |
| `features/directives/pre.spec.js` | 4 | ✔ 全部通过 |
| `features/directives/show.spec.js` | 5 | ✔ 全部通过 |
| `features/directives/static-style-parser.spec.js` | 4 | ✔ 全部通过 |
| `features/directives/style.spec.js` | 23 | ✔ 全部通过 |
| `features/directives/text.spec.js` | 3 | ✔ 全部通过 |
| `features/error-handling.spec.js` | 35 | ✔ 全部通过 |
| `features/filter/filter.spec.js` | 18 | ✔ 全部通过 |
| `features/global-api/assets.spec.js` | 4 | ✔ 全部通过 |
| `features/global-api/compile.spec.js` | 1 | ✔ 全部通过 |
| `features/global-api/config.spec.js` | 8 | ✔ 全部通过 |
| `features/global-api/extend.spec.js` | 9 | ✔ 全部通过 |
| `features/global-api/mixin.spec.js` | 10 | ✔ 全部通过 |
| `features/global-api/observable.spec.js` | 1 | ✔ 全部通过 |
| `features/global-api/set-delete.spec.js` | 8 | ✔ 全部通过 |
| `features/global-api/use.spec.js` | 5 | ✔ 全部通过 |
| `features/instance/init.spec.js` | 2 | ✔ 全部通过 |
| `features/instance/methods-data.spec.js` | 10 | ✔ 全部通过 |
| `features/instance/methods-events.spec.js` | 9 | ✔ 全部通过 |
| `features/instance/methods-lifecycle.spec.js` | 12 | ✔ 全部通过 |
| `features/instance/properties.spec.js` | 11 | ✔ 全部通过 |
| `features/instance/render-proxy.spec.js` | 9 | ✔ 全部通过 |
| `features/options/_scopeId.spec.js` | 5 | ✔ 全部通过 |
| `features/options/comments.spec.js` | 1 | ✔ 全部通过 |
| `features/options/components.spec.js` | 9 | ✔ 全部通过 |
| `features/options/computed.spec.js` | 14 | ✔ 全部通过 |
| `features/options/data.spec.js` | 10 | ✔ 全部通过 |
| `features/options/delimiters.spec.js` | 6 | ✔ 全部通过 |
| `features/options/directives.spec.js` | 11 | ✔ 全部通过 |
| `features/options/el.spec.js` | 7 | ✔ 全部通过 |
| `features/options/errorCaptured.spec.js` | 11 | ✔ 全部通过 |
| `features/options/extends.spec.js` | 2 | ✔ 全部通过 |
| `features/options/functional.spec.js` | 13 | ✔ 全部通过 |
| `features/options/inheritAttrs.spec.js` | 2 | ✔ 全部通过 |
| `features/options/inject.spec.js` | 31 | ✔ 全部通过 |
| `features/options/lifecycle.spec.js` | 15 | ✔ 全部通过 |
| `features/options/methods.spec.js` | 6 | ✔ 全部通过 |
| `features/options/mixins.spec.js` | 5 | ✔ 全部通过 |
| `features/options/name.spec.js` | 4 | ✔ 全部通过 |
| `features/options/parent.spec.js` | 1 | ✔ 全部通过 |
| `features/options/props.spec.js` | 43 | ✔ 全部通过 |
| `features/options/propsData.spec.js` | 2 | ✔ 全部通过 |
| `features/options/render.spec.js` | 3 | ✔ 全部通过 |
| `features/options/renderError.spec.js` | 2 | ✔ 全部通过 |
| `features/options/template.spec.js` | 8 | ✔ 全部通过 |
| `features/options/watch.spec.js` | 10 | ✔ 全部通过 |
| `features/ref.spec.js` | 9 | ✔ 全部通过 |
| `features/transition/transition-group.spec.js` | 9 | ✔ 全部通过 |
| `features/transition/transition-mode.spec.js` | 12 | ✔ 全部通过 |
| `features/transition/transition.spec.js` | 37 | ✔ 全部通过 |
| `modules/compiler/codeframe.spec.js` | 4 | ✔ 全部通过 |
| `modules/compiler/codegen.spec.js` | 62 | ✔ 全部通过 |
| `modules/compiler/compiler-options.spec.js` | 4 | ✔ 全部通过 |
| `modules/compiler/optimizer.spec.js` | 28 | ✔ 全部通过 |
| `modules/compiler/parser.spec.js` | 90 | ✔ 全部通过 |
| `modules/observer/dep.spec.js` | 6 | ✔ 全部通过 |
| `modules/observer/observer.spec.js` | 16 | ✔ 全部通过 |
| `modules/observer/scheduler.spec.js` | 8 | ✔ 全部通过 |
| `modules/observer/watcher.spec.js` | 12 | ✔ 全部通过 |
| `modules/server-compiler/compiler-options.spec.js` | 1 | ✔ 全部通过 |
| `modules/server-compiler/optimizer.spec.js` | 0 | 空文件，无用例 |
| `modules/sfc/sfc-parser.spec.js` | 11 | ✔ 全部通过 |
| `modules/util/error.spec.js` | 1 | ✔ 全部通过 |
| `modules/util/next-tick.spec.js` | 5 | ✔ 全部通过 |
| `modules/vdom/create-component.spec.js` | 6 | ✔ 全部通过 |
| `modules/vdom/create-element.spec.js` | 19 | ✔ 全部通过 |
| `modules/vdom/modules/attrs.spec.js` | 11 | ✔ 全部通过 |
| `modules/vdom/modules/class.spec.js` | 10 | ✔ 全部通过 |
| `modules/vdom/modules/directive.spec.js` | 1 | ✔ 全部通过 |
| `modules/vdom/modules/dom-props.spec.js` | 7 | ✔ 全部通过 |
| `modules/vdom/modules/events.spec.js` | 8 | ✔ 全部通过 |
| `modules/vdom/modules/style.spec.js` | 4 | ✔ 全部通过 |
| `modules/vdom/patch/children.spec.js` | 38 | ✔ 全部通过 |
| `modules/vdom/patch/edge-cases.spec.js` | 16 | ✔ 全部通过 |
| `modules/vdom/patch/element.spec.js` | 7 | ✔ 全部通过 |
| `modules/vdom/patch/hooks.spec.js` | 14 | ✔ 全部通过 |
| `modules/vdom/patch/hydration.spec.js` | 15 | ✔ 全部通过 |
| `security/cve-2024-6783.spec.js` | 25 | ✔ 全部通过 |
| `security/cve-2024-9506.spec.js` | 9 | ✔ 全部通过 |

## 4. 代码覆盖率

插桩范围与仓库 `test/unit/karma.cover.config.js` 一致。以下文件不统计覆盖率（仓库原有配置）：
- `src/compiler/parser/html-parser.js`
- `src/core/instance/proxy.js`
- `src/sfc/deindent.js`
- `src/platforms/weex/`

### 4.1 总体

| 指标 | 覆盖率 | 已覆盖 / 总数 |
| --- | ---: | ---: |
| 语句 Statements | **98.04%** | 4,744 / 4,839 |
| 分支 Branches | **92.50%** | 3,997 / 4,321 |
| 函数 Functions | **96.99%** | 677 / 698 |
| 行 Lines | **98.11%** | 4,625 / 4,714 |

统计了 `src/` 下 120 个源码文件。

### 4.2 按目录（`src/` 下）

| 目录 | 语句 | 分支 | 函数 | 行 |
| --- | ---: | ---: | ---: | ---: |
| `compiler/` | 98.54 | 92.92 | 95.45 | 98.88 |
| `compiler/codegen/` | 100 | 98.47 | 100 | 100 |
| `compiler/directives/` | 100 | 100 | 100 | 100 |
| `compiler/parser/` | 98.77 | 93.76 | 100 | 98.72 |
| `core/` | 100 | 100 | 0 | 100 |
| `core/components/` | 100 | 95.74 | 100 | 100 |
| `core/global-api/` | 100 | 95.35 | 100 | 100 |
| `core/instance/` | 99.80 | 91.62 | 100 | 100 |
| `core/instance/render-helpers/` | 100 | 96.77 | 100 | 100 |
| `core/observer/` | 99.67 | 96.77 | 100 | 99.66 |
| `core/util/` | 98.61 | 92.71 | 93.85 | 98.78 |
| `core/vdom/` | 100 | 96.47 | 100 | 100 |
| `core/vdom/helpers/` | 98.58 | 93.67 | 96.43 | 99.04 |
| `core/vdom/modules/` | 100 | 96.30 | 100 | 100 |
| `platforms/web/` | 91.43 | 88.89 | 100 | 91.43 |
| `platforms/web/compiler/` | 100 | 100 | 100 | 100 |
| `platforms/web/compiler/directives/` | 100 | 92.68 | 100 | 100 |
| `platforms/web/compiler/modules/` | 100 | 98.21 | 100 | 100 |
| `platforms/web/runtime/` | 98.29 | 88.51 | 100 | 98.25 |
| `platforms/web/runtime/components/` | 99.33 | 90.27 | 100 | 99.31 |
| `platforms/web/runtime/directives/` | 100 | 97.26 | 100 | 100 |
| `platforms/web/runtime/modules/` | 97.26 | 92.84 | 100 | 97.23 |
| `platforms/web/server/` | 80.00 | 0 | 33.33 | 80.00 |
| `platforms/web/util/` | 100 | 94.55 | 100 | 100 |
| `server/optimizing-compiler/` | 69.15 | 53.13 | 69.44 | 69.73 |
| `sfc/` | 100 | 95.56 | 100 | 100 |
| `shared/` | 100 | 94.52 | 100 | 100 |
| **全部** | **98.04** | **92.50** | **96.99** | **98.11** |

### 4.3 本次补丁修改的源码文件

| 文件 | 语句 | 分支 | 函数 | 行 | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| `compiler/parser/index.js` | 98.47 | 92.89 | 100 | 98.45 | CVE-2024-6783 |
| `platforms/web/compiler/modules/class.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/compiler/modules/style.js` | 100 | 93.33 | 100 | 100 | CVE-2024-6783 |
| `server/optimizing-compiler/codegen.js` | 73.27 | 57.69 | 66.67 | 73.27 | CVE-2024-6783，主要由 SSR 测试覆盖（见 5.2） |
| `server/optimizing-compiler/optimizer.js` | 76.47 | 67.44 | 80 | 78 | CVE-2024-6783，主要由 SSR 测试覆盖（见 5.2） |
| `compiler/parser/html-parser.js` | – | – | – | – | CVE-2024-9506，仓库配置不统计覆盖率 |
| `platforms/weex/compiler/modules/class.js`、`style.js` | – | – | – | – | CVE-2024-6783，仓库配置不统计 weex 覆盖率 |

## 5. 说明

### 5.1 与 `npm run test:unit` 的差异

用例集合与 `npm run test:unit` 完全相同（同一个入口 `test/unit/index.js`），只有浏览器不同：
- `npm run test:unit` 默认同时启动 Chrome、Firefox、Safari，本机没有 Firefox / Safari；
- `npm run test:cover` 通过 puppeteer 获取 Chrome，而安装依赖时用了 `--ignore-scripts`，puppeteer 没有下载浏览器。

所以本次用临时 karma 配置，把浏览器换成本机 Chrome（ChromeHeadless）。其他 webpack / babel / istanbul 配置都直接复用仓库原有的 `karma.base.config.js` 和 `karma.cover.config.js` 中的设置。
运行前需要设置 `NODE_OPTIONS=--openssl-legacy-provider`（webpack 4 在 Node 17+ 上需要）。

### 5.2 覆盖率较低的目录

- `server/optimizing-compiler/`（69%）和 `platforms/web/server/`（80%）：SSR 相关代码主要由 `test/ssr` 测试，单元测试只覆盖其中的编译部分，所以覆盖率偏低，属于仓库原有情况。
  本次补丁修改的 SSR 编译器代码由 `test/ssr`（155 个用例全部通过）和安全用例中的 SSR 部分覆盖，见两份 CVE 报告的“回归测试”一节。
- `core/` 根目录函数覆盖率为 0：该目录只有 `index.js`，里面的函数是 SSR 相关的 getter，单元测试不会调用。

### 5.3 运行日志中的提示

- `(node) Warning: Accessing non-existent property 'VERSION' of module exports inside circular dependency`：Node 20 对旧依赖的提示，不影响测试。
- `Browserslist: caniuse-lite is outdated`：依赖数据库过期提示，不影响测试。
- 用例运行过程中没有出现失败、跳过、浏览器断开或超时。

### 5.4 未包含的测试

本报告只覆盖单元测试（`test/unit`）。仓库中其他测试的最近一次结果见两份 CVE 报告的“回归测试”一节：

| 测试 | 结果 |
| --- | --- |
| `test/ssr` | 155 / 155 通过 |
| `test/weex` | 115 / 115 通过 |
| `test/e2e` | 未运行：依赖 phantomjs / selenium，本机未安装 |
| `test:types` | 未运行：本次没有修改 TypeScript 类型声明 |

## 6. 复现

```powershell
$env:NODE_OPTIONS="--openssl-legacy-provider"
# 仓库原有命令（需要 Chrome、Firefox、Safari）：
npm run test:unit
# 只跑安全用例：
npx karma start test/unit/security/karma.security.config.js
```
