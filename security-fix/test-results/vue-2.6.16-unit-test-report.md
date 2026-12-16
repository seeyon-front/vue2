# Vue 2.6.16 全量单元测试报告

| 项目 | 内容 |
| --- | --- |
| 被测代码 | 2.6.16 最终代码：2.6.15（分支 `v2.6.15`）+ 补全 CVE-2024-6783、CVE-2024-9506 的修复 |
| 测试范围 | `test/unit` 下全部单元测试：106 个 `*.spec.js` 文件（含 `security/` 2 个、`coverage-supplement/` 6 个），入口 `test/unit/index.js`（与 `npm run test:unit` / `npm run test:cover` 相同） |
| 执行时间 | 2026-12-16（GMT+8） |
| 运行环境 | Windows 11，Node v20.12.2，karma 3.1.4 + jasmine，webpack 4.28.4，ChromeHeadless 158 |
| 结论 | **1,700 个用例全部通过，0 失败，0 跳过**；覆盖率：语句 99.92%、分支 98.61%、函数 100%、行 99.92%；120 个源码文件**全部**达到“函数 100%、语句 / 分支 / 行 ≥ 95%”（用例扩充前 74 个） |

## 1. 结果汇总

| 指标 | 结果 |
| --- | --- |
| 用例总数 | 1,700 |
| 通过 | **1,700** |
| 失败 | 0 |
| 跳过 / 挂起 | 0 |
| 执行耗时 | 约 30 秒（浏览器内执行时间，不含 webpack 打包与启动） |
| spec 文件 | 106 个，其中 105 个含用例；`modules/server-compiler/optimizer.spec.js` 是仓库原有的空文件（0 字节） |

用例构成：仓库原有 1,296 个 + 两个 CVE 的安全用例 312 个（`test/unit/security/`）+ 覆盖率补充用例 92 个（`test/unit/coverage-supplement/`，见第 5 节）。

运行情况：
1. **用例扩充后**（`npm run test:all:cover`）：使用与仓库 `test/unit/karma.cover.config.js` 相同的 istanbul 插桩配置，`✔ 1700 tests completed`，归档在 `test-results/v2.6.16/`；
2. **用例扩充前**：同一份 2.6.16 代码，暂时移走 `test/unit/coverage-supplement/` 后运行，`✔ 1608 tests completed`，归档在 `test-results/v2.6.16-baseline/`；
3. **修改点覆盖率**（`npm run test:changed:cover -- --base v2.6.15`）：同一套用例，`✔ 1700 tests completed`，结果见 [`vue-2.6.16-changed-code-test-report.md`](./vue-2.6.16-changed-code-test-report.md)；
4. **按文件统计用例数**（第 3 节）：把每个 spec 文件包进一个以文件名命名的 describe 运行得到；原有 spec 文件此后没有改动，`security/` 与 `coverage-supplement/` 各行按最终结果填写。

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
| `security` 安全用例（CVE-2024-6783、CVE-2024-9506；2.6.15 已有 34 个，本版本扩充） | 2 | 312 | 312 | 0 |
| `coverage-supplement` 覆盖率补充用例（本次新增） | 6 | 92 | 92 | 0 |
| **合计** | **106** | **1,700** | **1,700** | **0** |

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
| `security/cve-2024-6783.spec.js` | 272 | ✔ 全部通过 |
| `coverage-supplement/compiler.spec.js` | 19 | ✔ 全部通过 |
| `coverage-supplement/core.spec.js` | 30 | ✔ 全部通过 |
| `coverage-supplement/environment.spec.js` | 12 | ✔ 全部通过 |
| `coverage-supplement/production.spec.js` | 12 | ✔ 全部通过 |
| `coverage-supplement/server-compiler.spec.js` | 7 | ✔ 全部通过 |
| `coverage-supplement/web-runtime.spec.js` | 12 | ✔ 全部通过 |
| `security/cve-2024-9506.spec.js` | 40 | ✔ 全部通过 |

## 4. 代码覆盖率

插桩范围与仓库 `test/unit/karma.cover.config.js` 一致，以下文件不统计（仓库原有配置）：`src/compiler/parser/html-parser.js`、`src/core/instance/proxy.js`、`src/sfc/deindent.js`、`src/platforms/weex/`。其中本版本改动过的 weex 编译器模块在 [`vue-2.6.16-changed-code-test-report.md`](./vue-2.6.16-changed-code-test-report.md) 中单独统计；weex 其余代码由 `test/weex` 测试（115 / 115 通过）。

目标（见 [`SPEC.md`](../SPEC.md) “覆盖率要求”）：每个源码文件函数 100%，语句、分支、行均不低于 95%。

### 4.1 总体

| 指标 | 用例扩充前（1,608 个用例） | 用例扩充后（1,700 个用例） |
| --- | --- | --- |
| 语句 | 99.07%（4,894 / 4,940） | **99.92%（4,936 / 4,940）** |
| 分支 | 94.2%（4,129 / 4,383） | **98.61%（4,322 / 4,383）** |
| 函数 | 98.3%（693 / 705） | **100%（705 / 705）** |
| 行 | 99.17%（4,770 / 4,810） | **99.92%（4,806 / 4,810）** |
| 达标文件数（120 个文件） | 74 | **120** |

两次结果都是同一份 2.6.16 代码，区别只在是否包含 `test/unit/coverage-supplement/`。结果目录：扩充前 `test-results/v2.6.16-baseline/`，扩充后 `test-results/v2.6.16/`，各含 `unit/` 与 `coverage/`（`coverage/html/index.html` 可逐行查看）。

### 4.2 扩充前未达标文件的补充结果

用例扩充前有 46 个文件未达标，扩充后全部达标。下表为“语句 / 分支 / 函数 / 行”覆盖率（%），补充用例所在的文件见第 5 节。

| 文件 | 扩充前 | 扩充后 | 达标 |
| --- | --- | --- | --- |
| `compiler/create-compiler.js` | 100 / 87.1 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `compiler/index.js` | 100 / 50 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `compiler/parser/index.js` | 99.06 / 94.32 / 100 / 99.05 | 100 / 99.01 / 100 / 100 | ✔ |
| `compiler/to-function.js` | 88.24 / 77.27 / 75 / 90.63 | 100 / 100 / 100 / 100 | ✔ |
| `core/global-api/index.js` | 100 / 50 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/global-api/use.js` | 100 / 87.5 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/index.js` | 100 / 100 / 0 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/events.js` | 100 / 91.18 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/init.js` | 100 / 93.55 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/inject.js` | 96.88 / 84 / 100 / 100 | 100 / 96 / 100 / 100 | ✔ |
| `core/instance/lifecycle.js` | 100 / 90 / 100 / 100 | 100 / 97.27 / 100 / 100 | ✔ |
| `core/instance/render-helpers/bind-dynamic-keys.js` | 100 / 90.91 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/render-helpers/bind-object-listeners.js` | 100 / 90 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/render-helpers/render-static.js` | 100 / 92.86 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/render-helpers/resolve-scoped-slots.js` | 100 / 90 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/instance/state.js` | 100 / 92 / 100 / 100 | 100 / 97.6 / 100 / 100 | ✔ |
| `core/observer/scheduler.js` | 100 / 88.37 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/util/debug.js` | 100 / 93.1 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/util/env.js` | 85.29 / 86.36 / 42.86 / 85.29 | 100 / 100 / 100 / 100 | ✔ |
| `core/util/error.js` | 100 / 87.5 / 100 / 100 | 100 / 95.83 / 100 / 100 | ✔ |
| `core/util/next-tick.js` | 100 / 90 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/util/options.js` | 99.42 / 93.46 / 100 / 100 | 100 / 99.35 / 100 / 100 | ✔ |
| `core/util/perf.js` | 100 / 80 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `core/vdom/create-component.js` | 100 / 94.59 / 100 / 100 | 100 / 98.65 / 100 / 100 | ✔ |
| `core/vdom/create-functional-component.js` | 100 / 86.11 / 100 / 100 | 100 / 97.22 / 100 / 100 | ✔ |
| `core/vdom/helpers/extract-props.js` | 100 / 88.89 / 100 / 100 | 100 / 96.3 / 100 / 100 | ✔ |
| `core/vdom/helpers/resolve-async-component.js` | 97.1 / 88.24 / 88.89 / 98.53 | 100 / 100 / 100 / 100 | ✔ |
| `core/vdom/modules/ref.js` | 100 / 94.44 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/compiler/directives/html.js` | 100 / 50 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/compiler/directives/model.js` | 100 / 94.87 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/compiler/directives/text.js` | 100 / 50 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/compiler/modules/style.js` | 100 / 93.33 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/entry-runtime-with-compiler.js` | 91.43 / 88.89 / 100 / 91.43 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/components/transition-group.js` | 98.81 / 80.77 / 100 / 98.8 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/directives/show.js` | 100 / 92.31 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/index.js` | 100 / 83.33 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/modules/attrs.js` | 100 / 84.91 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/modules/dom-props.js` | 85.42 / 92.16 / 100 / 84.44 | 97.92 / 100 / 100 / 97.78 | ✔ |
| `platforms/web/runtime/modules/events.js` | 100 / 78.13 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/runtime/transition-util.js` | 97.22 / 85 / 100 / 97.18 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/server/util.js` | 92.31 / 50 / 66.67 / 92.31 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/util/attrs.js` | 100 / 91.3 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `platforms/web/util/compat.js` | 100 / 75 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |
| `server/optimizing-compiler/codegen.js` | 92.08 / 82.69 / 86.67 / 92.08 | 100 / 96.15 / 100 / 100 | ✔ |
| `server/optimizing-compiler/modules.js` | 90.32 / 82.22 / 90 / 93.1 | 100 / 95.56 / 100 / 100 | ✔ |
| `server/optimizing-compiler/optimizer.js` | 98.33 / 93.02 / 100 / 100 | 100 / 100 / 100 / 100 | ✔ |

### 4.3 仍未达到 100% 的文件

以下 34 个文件已达标但未到 100%，剩余未覆盖代码逐条列在附录。

| 文件 | 语句 | 分支 | 函数 | 行 |
| --- | --- | --- | --- | --- |
| `server/optimizing-compiler/modules.js` | 100%（31 / 31） | 95.56%（43 / 45） | 100%（10 / 10） | 100%（29 / 29） |
| `sfc/parser.js` | 100%（55 / 55） | 95.56%（43 / 45） | 100%（8 / 8） | 100%（55 / 55） |
| `platforms/web/util/style.js` | 100%（30 / 30） | 95.65%（22 / 23） | 100%（5 / 5） | 100%（30 / 30） |
| `core/components/keep-alive.js` | 100%（58 / 58） | 95.74%（45 / 47） | 100%（14 / 14） | 100%（56 / 56） |
| `compiler/codeframe.js` | 100%（33 / 33） | 95.83%（23 / 24） | 100%（2 / 2） | 100%（30 / 30） |
| `core/util/error.js` | 100%（33 / 33） | 95.83%（23 / 24） | 100%（5 / 5） | 100%（31 / 31） |
| `core/instance/inject.js` | 100%（32 / 32） | 96%（24 / 25） | 100%（5 / 5） | 100%（31 / 31） |
| `core/vdom/helpers/update-listeners.js` | 100%（36 / 36） | 96%（24 / 25） | 100%（4 / 4） | 100%（36 / 36） |
| `server/optimizing-compiler/codegen.js` | 100%（101 / 101） | 96.15%（100 / 104） | 100%（15 / 15） | 100%（101 / 101） |
| `core/vdom/helpers/extract-props.js` | 100%（26 / 26） | 96.3%（26 / 27） | 100%（2 / 2） | 100%（26 / 26） |
| `compiler/optimizer.js` | 100%（48 / 48） | 96.43%（54 / 56） | 100%（6 / 6） | 100%（47 / 47） |
| `compiler/codegen/events.js` | 100%（69 / 69） | 96.67%（58 / 60） | 100%（9 / 9） | 100%（65 / 65） |
| `core/instance/render-helpers/bind-object-props.js` | 100%（19 / 19） | 96.77%（30 / 31） | 100%（2 / 2） | 100%（19 / 19） |
| `core/vdom/helpers/normalize-scoped-slots.js` | 96.88%（31 / 32） | 97.73%（43 / 44） | 100%（5 / 5） | 96.77%（30 / 31） |
| `platforms/web/runtime/modules/transition.js` | 100%（127 / 127） | 97.02%（163 / 168） | 100%（13 / 13） | 100%（127 / 127） |
| `platforms/web/runtime/modules/style.js` | 97.5%（39 / 40） | 97.06%（33 / 34） | 100%（3 / 3） | 97.5%（39 / 40） |
| `core/vdom/create-functional-component.js` | 100%（64 / 64） | 97.22%（35 / 36） | 100%（8 / 8） | 100%（61 / 61） |
| `core/vdom/modules/directives.js` | 100%（53 / 53） | 97.22%（35 / 36） | 100%（8 / 8） | 100%（53 / 53） |
| `platforms/web/util/class.js` | 100%（35 / 35） | 97.22%（35 / 36） | 100%（7 / 7） | 100%（33 / 33） |
| `core/instance/lifecycle.js` | 100%（149 / 149） | 97.27%（107 / 110） | 100%（15 / 15） | 100%（148 / 148） |
| `core/vdom/create-element.js` | 100%（59 / 59） | 97.44%（76 / 78） | 100%（4 / 4） | 100%（57 / 57） |
| `core/vdom/helpers/normalize-children.js` | 100%（31 / 31） | 97.44%（38 / 39） | 100%（4 / 4） | 100%（30 / 30） |
| `shared/util.js` | 100%（108 / 108） | 97.53%（79 / 81） | 100%（42 / 42） | 100%（102 / 102） |
| `core/instance/state.js` | 100%（153 / 153） | 97.6%（122 / 125） | 100%（25 / 25） | 100%（148 / 148） |
| `platforms/web/runtime/modules/dom-props.js` | 97.92%（47 / 48） | 100%（51 / 51） | 100%（4 / 4） | 97.78%（44 / 45） |
| `core/util/props.js` | 100%（97 / 97） | 97.94%（95 / 97） | 100%（14 / 14） | 100%（94 / 94） |
| `platforms/web/runtime/components/transition.js` | 100%（65 / 65） | 98.36%（60 / 61） | 100%（11 / 11） | 100%（61 / 61） |
| `compiler/parser/filter-parser.js` | 100%（72 / 72） | 98.41%（62 / 63） | 100%（3 / 3） | 100%（58 / 58） |
| `core/vdom/patch.js` | 100%（360 / 360） | 98.55%（340 / 345） | 100%（31 / 31） | 100%（345 / 345） |
| `core/vdom/create-component.js` | 100%（84 / 84） | 98.65%（73 / 74） | 100%（10 / 10） | 100%（84 / 84） |
| `compiler/codegen/index.js` | 100%（236 / 236） | 98.94%（279 / 282） | 100%（34 / 34） | 100%（232 / 232） |
| `core/observer/index.js` | 98.97%（96 / 97） | 99.12%（112 / 113） | 100%（12 / 12） | 98.96%（95 / 96） |
| `compiler/parser/index.js` | 100%（427 / 427） | 99.01%（401 / 405） | 100%（42 / 42） | 100%（420 / 420） |
| `core/util/options.js` | 100%（173 / 173） | 99.35%（152 / 153） | 100%（23 / 23） | 100%（161 / 161） |

### 4.4 覆盖率例外

无。`platforms/web/server/util.js` 中 `escapeChar` 的 `ESC[a] || a` 回退分支，`escape()` 正常调用时走不到（正则只匹配有实体的 4 个字符），用重写了 `replace` 的 `String` 子类把其他字符交给它来覆盖，验证“没有实体的字符原样保留”。

### 4.5 按目录（`src/` 下，扩充后）

| 目录 | 语句 | 分支 | 函数 | 行 |
| --- | ---: | ---: | ---: | ---: |
| `compiler/` | 100 | 98.76 | 100 | 100 |
| `compiler/codegen/` | 100 | 98.54 | 100 | 100 |
| `compiler/directives/` | 100 | 100 | 100 | 100 |
| `compiler/parser/` | 100 | 99 | 100 | 100 |
| `core/` | 100 | 100 | 100 | 100 |
| `core/components/` | 100 | 95.74 | 100 | 100 |
| `core/global-api/` | 100 | 100 | 100 | 100 |
| `core/instance/` | 100 | 98.04 | 100 | 100 |
| `core/instance/render-helpers/` | 100 | 99.35 | 100 | 100 |
| `core/observer/` | 99.67 | 99.54 | 100 | 99.66 |
| `core/util/` | 100 | 99 | 100 | 100 |
| `core/vdom/` | 100 | 98.33 | 100 | 100 |
| `core/vdom/helpers/` | 99.53 | 98.19 | 100 | 99.52 |
| `core/vdom/modules/` | 100 | 98.15 | 100 | 100 |
| `platforms/web/` | 100 | 100 | 100 | 100 |
| `platforms/web/compiler/` | 100 | 100 | 100 | 100 |
| `platforms/web/compiler/directives/` | 100 | 100 | 100 | 100 |
| `platforms/web/compiler/modules/` | 100 | 100 | 100 | 100 |
| `platforms/web/runtime/` | 100 | 100 | 100 | 100 |
| `platforms/web/runtime/components/` | 100 | 99.12 | 100 | 100 |
| `platforms/web/runtime/directives/` | 100 | 100 | 100 | 100 |
| `platforms/web/runtime/modules/` | 99.32 | 98.28 | 100 | 99.31 |
| `platforms/web/server/` | 100 | 100 | 100 | 100 |
| `platforms/web/util/` | 100 | 98.18 | 100 | 100 |
| `server/optimizing-compiler/` | 100 | 96.88 | 100 | 100 |
| `sfc/` | 100 | 95.56 | 100 | 100 |
| `shared/` | 100 | 97.53 | 100 | 100 |
| **全部** | **99.92** | **98.61** | **100** | **99.92** |

### 4.6 本次补丁修改的源码文件（扩充后）

整个文件的覆盖率（仓库原有口径）。只统计改动行的覆盖率见 [`vue-2.6.16-changed-code-test-report.md`](./vue-2.6.16-changed-code-test-report.md)（改动行语句、分支、函数、行均为 100%）。

| 文件 | 语句 | 分支 | 函数 | 行 | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| `shared/util.js` | 100 | 97.53 | 100 | 100 | CVE-2024-6783 |
| `compiler/codegen/events.js` | 100 | 96.67 | 100 | 100 | CVE-2024-6783、CVE-2024-9506 |
| `compiler/codegen/index.js` | 100 | 98.94 | 100 | 100 | CVE-2024-6783 |
| `compiler/create-compiler.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `compiler/directives/model.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `compiler/helpers.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `compiler/parser/index.js` | 100 | 99.01 | 100 | 100 | CVE-2024-6783、CVE-2024-9506 |
| `compiler/parser/text-parser.js` | 100 | 100 | 100 | 100 | CVE-2024-9506 |
| `compiler/to-function.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `core/util/options.js` | 100 | 99.35 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/compiler/directives/model.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/compiler/modules/class.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/compiler/modules/style.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/entry-runtime-with-compiler.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `platforms/web/server/util.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |
| `server/optimizing-compiler/codegen.js` | 100 | 96.15 | 100 | 100 | CVE-2024-6783 |
| `server/optimizing-compiler/optimizer.js` | 100 | 100 | 100 | 100 | CVE-2024-6783 |

## 5. 覆盖率补充用例

为使每个文件达标，在 `test/unit/coverage-supplement/` 新增 92 个用例。它们只验证现有行为，没有为覆盖率修改 `src/`；新文件由 `test/unit/index.js` 自动收录，随全量单测运行。

| 文件 | 用例数 | 覆盖的内容 |
| --- | ---: | --- |
| `compiler.spec.js` | 19 | `createCompilerCreator` 的警告 / 提示分流与选项合并、`compileToFunctions` 不带源码位置时的错误与提示、`detectErrors`、`optimize: false`、parser 的 `whitespace: "preserve"`、`slot=""`、混用插槽语法、`#` 无名插槽、小写 `.sync`、空 `v-text` / `v-html`、range 输入的 `v-model`；weex 编译器 class / style 模块 |
| `core.spec.js` | 30 | `Vue.use`、`$ssrContext`、`.once` 组件事件、`$emit` 多监听、`inject` 的 `__ob__` 与默认值工厂、未挂载的 `$forceUpdate`、冻结 data、`#id` 模板找不到、`deactivateChildComponent`、`config.performance`、`initState`、原型上的计算属性、渲染辅助函数、静默模式提示、组件构造函数名、`errorHandler` 重抛、无 `Promise` 的 `nextTick`、选项合并、`toArray` / `toObject`、重复销毁、`v-model` 回调合并、函数式组件 `_scopeId` / `slots()` 缓存、`createFunctionalComponent`、props 提示、`ref` in `v-for`、用户 watcher 无限循环、异步组件（构造函数、多个 owner、owner 先销毁、同步 resolve、默认 delay） |
| `environment.spec.js` | 12 | 模块加载时的环境检测：非原生 `Set`、weex、无 `window`；IE 下的调度器、`performance.now` 不可用、devtools 钩子、无 Performance API、IE9 禁用过渡、webkit 前缀事件与无 `requestAnimationFrame`、IE 下 textarea placeholder 与 value、Firefox 52 与不支持 passive 的事件监听、非浏览器下的换行解码检测与 `__patch__` |
| `production.spec.js` | 12 | `NODE_ENV === "production"` 时的分支：编译器、`compileToFunctions`、`initGlobalAPI`、`stateMixin`、实例初始化、无模板挂载、无效组件定义、选项合并、错误日志、`transition-group`、异步组件超时、生产模式下加载 `debug` / `perf` / `options` 模块 |
| `server-compiler.spec.js` | 7 | SSR 优化编译器：空模板、无 root / 平台选项的 `optimize`、`v-for` / `v-if` / `v-else` / `template` 在不可完全优化时的代码生成、`SELF` / `PARTIAL` 节点、枚举与布尔属性、`v-text`、textarea `v-model`、`isSSRUnsafeAttr`、`escape`（含没有实体的字符原样保留） |
| `web-runtime.spec.js` | 12 | SVG 无 `innerHTML` 时的 domProps、`<embed allowfullscreen>`、在 flush 中添加的监听器忽略旧事件、`v-show` 初始隐藏与销毁、过渡工具函数、`transition-group`（无子节点、文本子节点、无 data 的 keyed vnode、未加 key 的组件名、移动过渡的 `_moveCb`）、`outerHTML` 缺失时取模板、`mustUseProp` / `getXlinkProp` |
| **合计** | **92** | |

补充用例用到的两个测试手段（`coverage-supplement/helpers.js`）：

- **生产模式**：karma 构建中 `process.env.NODE_ENV` 改为在运行时读取 `window.__VUE_TEST_NODE_ENV__`（`test/unit/karma.base.config.js`，未设置时与原来一样是开发模式），`setNodeEnv("production")` 切换后可以执行只在生产模式运行的分支，用例结束时恢复。
- **环境检测**：浏览器 UA、`Set`、`requestAnimationFrame` 等在模块首次加载时就已确定。`patch` 临时伪造全局对象，`isolateModules` + `reload` / `mockModule` 在 webpack 模块缓存中重新加载模块，`evaluateWithoutWindow` 在 `window` 未定义的情况下执行模块；用例结束后恢复全局对象、模块缓存以及 `config.optionMergeStrategies`、`Vue.prototype` 等共享状态。

补充前后原有用例的结果不变（1,296 个全部通过）。

## 6. 说明

### 6.1 与 `npm run test:unit` 的差异

用例集合与 `npm run test:unit` 完全相同（同一个入口 `test/unit/index.js`），只有浏览器不同：
- `npm run test:unit` 默认同时启动 Chrome、Firefox、Safari，本机没有 Firefox / Safari；
- `npm run test:cover` 通过 puppeteer 获取 Chrome，而安装依赖时用了 `--ignore-scripts`，puppeteer 没有下载浏览器。

所以本次用临时 karma 配置，把浏览器换成本机 Chrome（ChromeHeadless）。其他 webpack / babel / istanbul 配置都直接复用仓库原有的 `karma.base.config.js` 和 `karma.cover.config.js` 中的设置。
运行前需要设置 `NODE_OPTIONS=--openssl-legacy-provider`（webpack 4 在 Node 17+ 上需要）。

### 6.2 SSR 相关代码

SSR 相关代码主要由 `test/ssr` 测试（155 个用例全部通过），单元测试覆盖其中的编译部分。补充用例后 `server/optimizing-compiler/`、`platforms/web/server/` 均已达标。

### 6.3 运行日志中的提示

- `(node) Warning: Accessing non-existent property 'VERSION' of module exports inside circular dependency`：Node 20 对旧依赖的提示，不影响测试。
- `Browserslist: caniuse-lite is outdated`：依赖数据库过期提示，不影响测试。
- 用例运行过程中没有出现失败、跳过、浏览器断开或超时。

### 6.4 未包含的测试

本报告只覆盖单元测试（`test/unit`）。仓库中其他测试的最近一次结果见两份 CVE 报告的“回归测试”一节：

| 测试 | 结果 |
| --- | --- |
| `test/ssr` | 155 / 155 通过 |
| `test/weex` | 115 / 115 通过 |
| `test/e2e` | 未运行：依赖 phantomjs / selenium，本机未安装 |
| `test:types` | 未运行：本次没有修改 TypeScript 类型声明 |

## 7. 复现

```powershell
$env:NODE_OPTIONS="--openssl-legacy-provider"
# 仓库原有命令（需要 Chrome、Firefox、Safari）：
npm run test:unit
# 只跑安全用例：
npx karma start test/unit/security/karma.security.config.js
# 全量单测 + 覆盖率（结果写到 test-results/unit/、test-results/coverage/）：
npm run test:all:cover
# 归档为本版本用例扩充后的结果（扩充前用 v2.6.16-baseline）：
npm run test:archive -- v2.6.16
```

## 附录：剩余未覆盖代码

用例扩充后仍未执行的语句与分支走向（65 处，函数全部执行），全部位于已达标的文件。分支类型后的 `#n` 为走向序号（if：#0 条件成立、#1 不成立；三元：#0 / #1；`&&` / `||`：第 n 个操作数）。

| 位置 | 类型 | 代码 | 说明 |
| --- | --- | --- | --- |
| `compiler/codeframe.js:7` | 分支 default-arg #0 | `start: number = 0,` | 文件已达标，未再补充 |
| `compiler/codegen/events.js:132` | 分支 binary-expr #1 | `if (__WEEX__ && handler.params) {` | weex 构建常量，web 单测中为 false |
| `compiler/codegen/events.js:178` | 分支 binary-expr #1 | `if (__WEEX__ && handler.params) {` | weex 构建常量，web 单测中为 false |
| `compiler/codegen/index.js:32` | 分支 binary-expr #1 | `const isReservedTag = options.isReservedTag \|\| no` | 文件已达标，未再补充 |
| `compiler/codegen/index.js:457` | 分支 binary-expr #1 | `? `(${el.if})?${genChildren(el, state) \|\| 'undefined'}:undefined`` | 文件已达标，未再补充 |
| `compiler/codegen/index.js:592` | 分支 cond-expr #0 | `? generateValue(prop.value)` | 文件已达标，未再补充 |
| `compiler/optimizer.js:62` | 分支 if #1 | `if (!block.static) {` | 文件已达标，未再补充 |
| `compiler/optimizer.js:87` | 分支 if #1 | `if (node.children) {` | 文件已达标，未再补充 |
| `compiler/parser/filter-parser.js:69` | 分支 if #1 | `} else if (lastFilterIndex !== 0) {` | 文件已达标，未再补充 |
| `compiler/parser/index.js:231` | 分支 binary-expr #1 | `if (isIE && ns === 'svg') {` | 运行环境检测结果，Chrome 中恒定 |
| `compiler/parser/index.js:342` | 分支 binary-expr #1 | `currentParent.tag === 'textarea' &&` | 文件已达标，未再补充 |
| `compiler/parser/index.js:343` | 分支 binary-expr #2 | `currentParent.attrsMap.placeholder === text` | 文件已达标，未再补充 |
| `compiler/parser/index.js:698` | 分支 if #1 | `if (process.env.NEW_SLOT_SYNTAX) {` | 特性开关（构建常量），当前取值下另一分支不会执行 |
| `core/components/keep-alive.js:23` | 分支 if #1 | `} else if (isRegExp(pattern)) {` | 文件已达标，未再补充 |
| `core/components/keep-alive.js:34` | 分支 if #1 | `if (entry) {` | 文件已达标，未再补充 |
| `core/instance/inject.js:45` | 分支 cond-expr #1 | `: Object.keys(inject)` | 文件已达标，未再补充 |
| `core/instance/lifecycle.js:79` | 分支 if #1 | `if (vm.$el) {` | 文件已达标，未再补充 |
| `core/instance/lifecycle.js:253` | 分支 if #1 | `if (vm._vnode) { // update child tree's parent` | 文件已达标，未再补充 |
| `core/instance/lifecycle.js:268` | 分支 binary-expr #1 | `const propKeys = vm.$options._propKeys \|\| []` | 文件已达标，未再补充 |
| `core/instance/render-helpers/bind-object-props.js:24` | 分支 if #1 | `if (value) {` | 文件已达标，未再补充 |
| `core/instance/state.js:117` | 分支 binary-expr #1 | `: data \|\| {}` | 文件已达标，未再补充 |
| `core/instance/state.js:186` | 分支 if #1 | `if (!isSSR) {` | 文件已达标，未再补充 |
| `core/instance/state.js:222` | 分支 cond-expr #1 | `: createGetterInvoker(userDef)` | 文件已达标，未再补充 |
| `core/observer/index.js:48` | 分支 if #1 | `if (hasProto) {` | 运行环境检测结果，Chrome 中恒定 |
| `core/observer/index.js:51` | 语句 | `copyAugment(value, arrayMethods, arrayKeys)` | 文件已达标，未再补充 |
| `core/util/error.js:78` | 分支 binary-expr #1 | `if ((inBrowser \|\| inWeex) && typeof console !== 'undefined') {` | 运行环境检测结果，Chrome 中恒定 |
| `core/util/options.js:56` | 分支 cond-expr #1 | `: Object.keys(from)` | 文件已达标，未再补充 |
| `core/util/props.js:57` | 分支 binary-expr #1 | `!(__WEEX__ && isObject(value) && ('@binding' in value))` | weex 构建常量，web 单测中为 false |
| `core/util/props.js:57` | 分支 binary-expr #2 | `!(__WEEX__ && isObject(value) && ('@binding' in value))` | weex 构建常量，web 单测中为 false |
| `core/vdom/create-component.js:201` | 分支 binary-expr #1 | `if (__WEEX__ && isRecyclableComponent(vnode)) {` | weex 构建常量，web 单测中为 false |
| `core/vdom/create-element.js:74` | 分支 if #1 | `if (!__WEEX__ \|\| !('@binding' in data.key)) {` | weex 构建常量，web 单测中为 false |
| `core/vdom/create-element.js:74` | 分支 binary-expr #1 | `if (!__WEEX__ \|\| !('@binding' in data.key)) {` | weex 构建常量，web 单测中为 false |
| `core/vdom/create-functional-component.js:126` | 分支 binary-expr #1 | `const vnodes = normalizeChildren(vnode) \|\| []` | 文件已达标，未再补充 |
| `core/vdom/helpers/extract-props.js:68` | 分支 if #1 | `if (!preserve) {` | 文件已达标，未再补充 |
| `core/vdom/helpers/normalize-children.js:68` | 分支 if #1 | `} else if (c !== '') {` | 文件已达标，未再补充 |
| `core/vdom/helpers/normalize-scoped-slots.js:22` | 分支 if #0 | `} else if (` | 文件已达标，未再补充 |
| `core/vdom/helpers/normalize-scoped-slots.js:32` | 语句 | `return prevSlots` | 文件已达标，未再补充 |
| `core/vdom/helpers/update-listeners.js:67` | 分支 binary-expr #1 | `if (__WEEX__ && isPlainObject(def)) {` | weex 构建常量，web 单测中为 false |
| `core/vdom/modules/directives.js:108` | 分支 binary-expr #1 | `return dir.rawName \|\| `${dir.name}.${Object.keys(dir.modifiers \|\| {}).join('.')}`` | 文件已达标，未再补充 |
| `core/vdom/patch.js:471` | 分支 if #1 | `} else if (newStartIdx > newEndIdx) {` | 文件已达标，未再补充 |
| `core/vdom/patch.js:558` | 分支 if #1 | `if (process.env.NODE_ENV !== 'production') {` | 生产模式分支，文件已达标，未再补充 |
| `core/vdom/patch.js:607` | 分支 if #1 | `if (process.env.NODE_ENV !== 'production') {` | 生产模式分支，文件已达标，未再补充 |
| `core/vdom/patch.js:731` | 分支 if #1 | `} else if (process.env.NODE_ENV !== 'production') {` | 生产模式分支，文件已达标，未再补充 |
| `core/vdom/patch.js:757` | 分支 cond-expr #0 | `oldElm._leaveCb ? null : parentElm,` | 文件已达标，未再补充 |
| `platforms/web/runtime/components/transition.js:152` | 分支 cond-expr #1 | `: child.key` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/dom-props.js:57` | 语句 | `elm.removeChild(elm.firstChild)` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/style.js:41` | 分支 if #0 | `if (name in emptyStyle) {` | 运行环境检测结果，Chrome 中恒定 |
| `platforms/web/runtime/modules/style.js:42` | 语句 | `return name` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/transition.js:93` | 分支 cond-expr #0 | `? (typeof appear === 'function' ? appear : enter)` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/transition.js:121` | 分支 if #1 | `if (expectsCSS) {` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/transition.js:231` | 分支 if #1 | `if (expectsCSS) {` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/transition.js:318` | 分支 cond-expr #0 | `? invokerFns[0]` | 文件已达标，未再补充 |
| `platforms/web/runtime/modules/transition.js:343` | 分支 cond-expr #1 | `} : {}` | 文件已达标，未再补充 |
| `platforms/web/util/class.js:16` | 分支 if #1 | `if (parentNode && parentNode.data) {` | 文件已达标，未再补充 |
| `platforms/web/util/style.js:47` | 分支 if #1 | `if (checkChild) {` | 文件已达标，未再补充 |
| `server/optimizing-compiler/codegen.js:101` | 分支 cond-expr #1 | `: genText(el)` | 文件已达标，未再补充 |
| `server/optimizing-compiler/codegen.js:221` | 分支 cond-expr #1 | `: []` | 文件已达标，未再补充 |
| `server/optimizing-compiler/codegen.js:235` | 分支 if #1 | `} else if (c.type === 3) {` | 文件已达标，未再补充 |
| `server/optimizing-compiler/codegen.js:264` | 分支 if #1 | `} else if (s.type === EXPRESSION) {` | 文件已达标，未再补充 |
| `server/optimizing-compiler/modules.js:55` | 分支 if #1 | `if (isRenderableAttr(name) &&` | 文件已达标，未再补充 |
| `server/optimizing-compiler/modules.js:97` | 分支 binary-expr #1 | `value: `_ssrClass(${staticClass \|\| 'null'},${classBinding \|\| 'null'})`` | 文件已达标，未再补充 |
| `sfc/parser.js:35` | 分支 if #1 | `if (range.start != null) {` | 文件已达标，未再补充 |
| `sfc/parser.js:38` | 分支 if #1 | `if (range.end != null) {` | 文件已达标，未再补充 |
| `shared/util.js:201` | 分支 cond-expr #1 | `return str.replace(camelizeRE, (_, c) => c ? c.toUpperCase() : '')` | 文件已达标，未再补充 |
| `shared/util.js:248` | 分支 cond-expr #1 | `: polyfillBind` | 文件已达标，未再补充 |
