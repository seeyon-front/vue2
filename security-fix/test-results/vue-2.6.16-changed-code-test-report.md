# Vue 2.6.16 修改点单元测试与覆盖率报告

针对 2.6.16 相对 2.6.15（分支 `v2.6.15`，提交 `ccd0db4d`）改动的源码（补全 CVE-2024-6783、CVE-2024-9506 两个修复）：涉及哪些单元测试、改动的代码被覆盖到什么程度。

| 项目 | 内容 |
| --- | --- |
| 版本 | `vue@2.6.16`（分支 `v2.6.16`）最终代码，对比 2.6.15 |
| 统计范围 | 相对 `v2.6.15` 改动过的 `src/` 代码：15 个文件、309 行（新增或修改后的行） |
| 执行时间 | 2026-12-16（全量单测 26.1 秒） |
| 运行环境 | Windows 11，Node v20.12.2，HeadlessChrome 158.0.0，karma 3.1.4 + jasmine |
| 单元测试 | **1700 / 1700 通过**（原有 1296 + 安全用例 312 + 覆盖率补充用例 92） |
| 改动行覆盖率 | 语句 **100%（153 / 153）**、分支 **100%（104 / 104）**、函数 **100%（8 / 8）**、行 **100%（148 / 148）** |
| 安全用例 | 312 个：2.6.15 上 **218 个失败**（命中漏洞），2.6.16 上全部通过 |
| 用例扩充前 | 不含 `coverage-supplement/` 的 1608 个用例：改动行语句 100%（153 / 153）、分支 100%（104 / 104）、函数 100%（8 / 8）、行 100%（148 / 148）（`test-results/v2.6.16-baseline/coverage/changed/`） |
| 复现 | `npm run test:changed:cover -- --base v2.6.15`（结果在 `test-results/coverage/changed/`，逐行覆盖率见 `html/index.html`；本版本归档在 `test-results/v2.6.16/coverage/changed/`） |

## 1. 结论

1. 改动的 148 行可执行代码全部被单元测试执行，104 个分支走向全部覆盖（100%）；声明在改动行上的 8 个函数（`findInterpolation`、`matchForAlias`、`matchModifiers`、`stripModifiers`、`stripInvocation`、`isObjectPrototypeKey`、`getOption`、`extendOptions`）均被调用。
2. 仓库原有单元测试只覆盖了改动行中 93.42%（142 / 152） 的语句、88.24%（90 / 102） 的分支；加上两个 CVE 的安全用例后为 100%（用例扩充前已达标），覆盖率补充用例没有改变改动行的覆盖率。
3. 安全用例在 2.6.15 上 218 个失败、在 2.6.16 上全部通过；全量单测、SSR、weex、lint、flow、构建全部通过；正常模板的编译输出与 2.6.15 逐字节一致。

## 2. 修改点清单

| 文件 | CVE | 改动 | 改动行数 |
| --- | --- | --- | ---: |
| `src/compiler/codegen/events.js` | 两个 | 6783：`modifierCode` / `keyCodes` / `keyNames` 只查自身属性；9506：`stripInvocation` 代替 `fnInvokeRE` | 27 |
| `src/compiler/codegen/index.js` | CVE-2024-6783 | `CodegenState` 的指令表为无原型对象 | 4 |
| `src/compiler/create-compiler.js` | CVE-2024-6783 | `finalOptions` 原型为 `baseOptions` 的无原型副本；选项读取与拷贝跳过 `Object.prototype` | 21 |
| `src/compiler/directives/model.js` | CVE-2024-6783 | `genComponentModel` 默认修饰符为无原型对象 | 2 |
| `src/compiler/helpers.js` | CVE-2024-6783 | `addHandler`：`events` / `nativeEvents`、事件处理对象为无原型对象，默认修饰符为冻结的无原型空对象 | 17 |
| `src/compiler/parser/index.js` | 两个 | 6783：AST 元素改为逐个赋值，文本 / 注释节点、`parseFor`、`parseModifiers`、`.prop` 修饰符改为无原型对象；9506：`matchForAlias`、`matchModifiers`、`stripModifiers` 代替 `forAliasRE`、`modifierRE` | 83 |
| `src/compiler/parser/text-parser.js` | CVE-2024-9506 | 新增 `findInterpolation`，`parseText` 改用它 | 79 |
| `src/compiler/to-function.js` | CVE-2024-6783 | 调用方选项拷贝到无原型对象 | 4 |
| `src/core/util/options.js` | CVE-2024-6783 | `mergeOptions` 不合并 `Object.prototype` 上的键 | 8 |
| `src/platforms/web/compiler/directives/model.js` | CVE-2024-6783 | `genDefaultModel` 默认修饰符为无原型对象 | 2 |
| `src/platforms/web/entry-runtime-with-compiler.js` | CVE-2024-6783 | `$mount` 用 `getOption` 读 `delimiters` / `comments` | 5 |
| `src/platforms/web/server/util.js` | CVE-2024-6783 | `propsToAttrMap` 为无原型对象 | 7 |
| `src/platforms/weex/compiler/directives/model.js` | CVE-2024-6783 | `genDefaultModel` 默认修饰符为无原型对象 | 2 |
| `src/server/optimizing-compiler/optimizer.js` | CVE-2024-6783 | `optimizeSiblings` 构造的 template 元素改为逐个赋值 | 13 |
| `src/shared/util.js` | CVE-2024-6783 | 新增 `isObjectPrototypeKey`、`getOption`、`extendOptions` | 35 |

“改动行数”是 diff 中新增或修改后的行，含注释；覆盖率只统计其中的可执行代码。

## 3. 测试用例

### 3.1 安全用例（`test/unit/security/`）

| 用例组（describe） | 数量 | 内容 | 2.6.15 | 2.6.16 |
| --- | ---: | --- | --- | --- |
| CVE-2024-6783: prototype pollution -> XSS in template compiler | 25 | 不可枚举污染 6 个 key × web / SSR / weex / 挂载 + 1 个回归 | 25 ✔ | 25 ✔ |
| CVE-2024-6783: enumerable prototype pollution (plain assignment) | 69 | 可枚举污染 9 个 AST 字段 × web / SSR / weex / 挂载；`v-for` 结果合并 3 个字段 × 3 个编译器；事件处理（`@keyup.enter`、自定义修饰符、`v-model`）4 个 key × 两种污染方式 × 3 个编译器 | 45 ✖ / 24 ✔ | 69 ✔ |
| CVE-2024-6783: AST objects have no prototype | 5 | AST 元素、`attrsMap`、`rawAttrsMap`、文本 / 插值 / 注释节点、事件与修饰符对象、SSR template 分组节点均无原型；可枚举污染不会被拷贝到节点上 | 3 ✖ / 2 ✔ | 5 ✔ |
| CVE-2024-6783: regression of class / style / event code generation | 8 | 回归：weex class/style（静态、绑定、插值）、SSR class/style/v-show/v-bind 对象/scopeId、事件修饰符与按键别名、native 事件、v-for 别名 | 8 ✔ | 8 ✔ |
| CVE-2024-6783: pollution sweep over all compiler-read keys | 12 | 对编译器读取的 125 个字段名 / 修饰符 / 属性名逐一做两种污染，覆盖事件、插槽、v-model、v-for 等的复杂模板：三个编译器的生成代码中不得出现原样拼接的污染值，且与未污染时完全相同 | 12 ✖ | 12 ✔ |
| CVE-2024-6783: compiler options and event defaults ignore Object.prototype | 153 | 36 个编译选项名、修饰符名、指令名 × web / SSR / weex / `Vue.compile`，6 种污染值 × 两种污染方式，生成代码与未污染时相同；`delimiters` / `comments` 挂载、`mergeOptions` 与 `Vue.extend`、组件自身与继承的选项、基础选项没有 modules / directives、`.prop` 简写修饰符、事件对象无原型 | 151 ✖ / 2 ✔ | 153 ✔ |
| CVE-2024-9506: ReDoS in parseHTML | 14 | 官方 PoC × 3 个标签、500 个 `</textarea`、完整编译；`</tag`、大写 `</TAG`、`</` 三种退化形态 × 3 个标签 | 14 ✔ | 14 ✔ |
| CVE-2024-9506: ReDoS in parseHTML › behavior of stacked-tag parsing stays unchanged | 4 | 纯文本标签解析行为不变 | 4 ✔ | 4 ✔ |
| CVE-2024-9506: ReDoS in parseHTML › same result as the 2.6.14 regex implementation (differential fuzzing) | 4 | 差分测试：每个标签 3,000 组固定种子随机输入，与 2.6.14 的正则实现逐一对比；textarea 连续换行 | 4 ✔ | 4 ✔ |
| CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | 5 | 回归：条件注释、doctype、`<p>` / `<li>` 自动闭合、`</br>` / `</p>`、未闭合条件注释、无回调解析 | 5 ✔ | 5 ✔ |
| CVE-2024-9506: other super-linear regexes in the template compiler | 8 | `v-for` 别名、插值（默认与自定义分隔符）、事件处理函数、修饰符（事件与 `.prop` 简写）的退化输入；非字符串文本的回归 | 7 ✖ / 1 ✔ | 8 ✔ |
| CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | 5 | 差分测试：插值（8 组分隔符）、插值表达式源码、`v-for`、指令修饰符与参数、事件处理函数调用判断，各 5,000 组固定种子随机输入与 2.6.14 的正则逐一对比 | 5 ✔ | 5 ✔ |
| **合计** | **312** | | **218 ✖** / 94 ✔ | **312 ✔** |

说明：

- 2.6.15 一列是在 `v2.6.15` 的临时 worktree 中放入同一套用例运行的结果（全量单测，所有结果都已返回）；失败 = 命中漏洞。
- 可枚举污染一组中，2.6.15 上通过的 24 个是：`v-if`、`:key`（读自属性表，属性表在 2.6.15 已是逐个赋值的无原型对象）；`v-for` 的 `value`、`alias`（不会进入生成代码）；SSR 编译器的事件用例（SSR 输出不生成客户端事件处理函数）；不可枚举的 `value`。
- 不可枚举污染一组（2.6.15 原有用例）、CVE-2024-9506 的 parseHTML 相关用例在 2.6.15 已修复，两个版本都通过。
- 编译选项与默认值一组中，2.6.15 上通过的 2 个是回归用例（组件自身与继承的选项仍然生效、基础选项没有 modules / directives 时的合并）。
- 两个版本的详细对比见 [`CVE-2024-6783-v2.6.16-report.md`](./CVE-2024-6783-v2.6.16-report.md)、[`CVE-2024-9506-v2.6.16-report.md`](./CVE-2024-9506-v2.6.16-report.md)。
- 每个用例的名称与结果见文末附录。

### 3.2 原有单元测试中涉及修改点的部分

原有用例（`test/unit` 下除 `security/`、`coverage-supplement/` 以外的 1296 个）中，`test/unit/modules/compiler/`（parser、codegen、optimizer、compiler-options）以及 `test/unit/features/`（指令、事件、`v-model`、插槽、组件等）在编译模板时会执行改动的代码。按用例来源拆分的改动行覆盖率：

| 用例来源 | 用例数 | 语句 | 分支 | 函数 | 行 |
| --- | ---: | --- | --- | --- | --- |
| 只运行原有用例 | 1296 | 93.42%（142 / 152） | 88.24%（90 / 102） | 100%（8 / 8） | 93.88%（138 / 147） |
| 原有 + 安全用例（用例扩充前） | 1608 | 100%（153 / 153） | 100%（104 / 104） | 100%（8 / 8） | 100%（148 / 148） |
| **全部用例**（用例扩充后，含覆盖率补充用例 92 个） | **1700** | **100%（153 / 153）** | **100%（104 / 104）** | **100%（8 / 8）** | **100%（148 / 148）** |

只运行原有用例时未完全覆盖的改动文件：`src/compiler/codegen/events.js`、`src/compiler/create-compiler.js`、`src/compiler/parser/index.js`、`src/compiler/parser/text-parser.js`、`src/core/util/options.js`、`src/shared/util.js`；未被任何原有用例加载的改动文件：`src/platforms/weex/compiler/directives/model.js`。原有 karma 用例不测 weex 编译器（weex 用例在 `test/weex` 中针对构建产物运行），污染相关的分支（例如跳过 `Object.prototype` 上的键）只有安全用例会走到。

## 4. 覆盖率

### 4.1 汇总

| 范围 | 语句 | 分支 | 函数 | 行 |
| --- | --- | --- | --- | --- |
| **改动行** | **100%（153 / 153）** | **100%（104 / 104）** | **100%（8 / 8）** | **100%（148 / 148）** |
| 改动文件（整个文件） | 99.93%（1446 / 1447） | 98.96%（1326 / 1340） | 100%（211 / 211） | 99.93%（1407 / 1408） |
| 全仓库 `src/`（仓库原有统计口径，见 4.6） | 99.92%（4936 / 4940） | 98.61%（4322 / 4383） | 100%（705 / 705） | 99.92%（4806 / 4810） |

### 4.2 按文件

| 文件 | 改动行：语句 | 改动行：分支 | 改动行：行 | 整个文件：语句 | 整个文件：分支 | 整个文件：函数 | 整个文件：行 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `src/compiler/codegen/events.js` | 100%（14 / 14） | 100%（20 / 20） | 100%（12 / 12） | 100%（69 / 69） | 96.67%（58 / 60） | 100%（9 / 9） | 100%（65 / 65） |
| `src/compiler/codegen/index.js` | 100%（1 / 1） | – | 100%（1 / 1） | 100%（236 / 236） | 98.94%（279 / 282） | 100%（34 / 34） | 100%（232 / 232） |
| `src/compiler/create-compiler.js` | 100%（9 / 9） | 100%（17 / 17） | 100%（9 / 9） | 100%（35 / 35） | 100%（31 / 31） | 100%（5 / 5） | 100%（35 / 35） |
| `src/compiler/directives/model.js` | 100%（1 / 1） | 100%（2 / 2） | 100%（1 / 1） | 100%（50 / 50） | 100%（29 / 29） | 100%（8 / 8） | 100%（48 / 48） |
| `src/compiler/helpers.js` | 100%（9 / 9） | 100%（8 / 8） | 100%（9 / 9） | 100%（80 / 80） | 100%（76 / 76） | 100%（15 / 15） | 100%（79 / 79） |
| `src/compiler/parser/index.js` | 100%（49 / 49） | 100%（13 / 13） | 100%（47 / 47） | 100%（427 / 427） | 99.01%（401 / 405） | 100%（42 / 42） | 100%（420 / 420） |
| `src/compiler/parser/text-parser.js` | 100%（38 / 38） | 100%（26 / 26） | 100%（38 / 38） | 100%（50 / 50） | 100%（30 / 30） | 100%（2 / 2） | 100%（50 / 50） |
| `src/compiler/to-function.js` | 100%（1 / 1） | – | 100%（1 / 1） | 100%（34 / 34） | 100%（22 / 22） | 100%（8 / 8） | 100%（32 / 32） |
| `src/core/util/options.js` | 100%（3 / 3） | 100%（6 / 6） | 100%（3 / 3） | 100%（173 / 173） | 99.35%（152 / 153） | 100%（23 / 23） | 100%（161 / 161） |
| `src/platforms/web/compiler/directives/model.js` | 100%（1 / 1） | 100%（2 / 2） | 100%（1 / 1） | 100%（66 / 66） | 100%（78 / 78） | 100%（5 / 5） | 100%（66 / 66） |
| `src/platforms/web/entry-runtime-with-compiler.js` | – | – | – | 100%（35 / 35） | 100%（36 / 36） | 100%（3 / 3） | 100%（35 / 35） |
| `src/platforms/web/server/util.js` | 100%（5 / 5） | – | 100%（5 / 5） | 100%（13 / 13） | 100%（2 / 2） | 100%（3 / 3） | 100%（13 / 13） |
| `src/platforms/weex/compiler/directives/model.js` | 100%（1 / 1） | 100%（2 / 2） | 100%（1 / 1） | 90.91%（10 / 11） | 83.33%（10 / 12） | 100%（2 / 2） | 90.91%（10 / 11） |
| `src/server/optimizing-compiler/optimizer.js` | 100%（10 / 10） | – | 100%（10 / 10） | 100%（60 / 60） | 100%（43 / 43） | 100%（10 / 10） | 100%（59 / 59） |
| `src/shared/util.js` | 100%（11 / 11） | 100%（8 / 8） | 100%（10 / 10） | 100%（108 / 108） | 97.53%（79 / 81） | 100%（42 / 42） | 100%（102 / 102） |

### 4.3 改动所在的函数

包含改动行的最内层函数，统计函数内全部代码（含未改动的部分）。

| 文件 | 函数（起始行） | 调用次数 | 语句 | 分支 | 未覆盖的行 |
| --- | --- | ---: | --- | --- | --- |
| `src/compiler/codegen/events.js` | `stripInvocation`（104） | 22,889 | 100%（9 / 9） | 100%（12 / 12） | – |
| `src/compiler/codegen/events.js` | `genHandler`（114） | 22,895 | 100%（34 / 34） | 94.12%（32 / 34） | 132、178 |
| `src/compiler/codegen/events.js` | `genFilterCode`（195） | 3,091 | 100%（6 / 6） | 100%（6 / 6） | – |
| `src/compiler/codegen/index.js` | `CodegenState 构造函数`（24） | 9,401 | 100%（11 / 11） | 83.33%（5 / 6） | 32 |
| `src/compiler/create-compiler.js` | `createCompiler`（8） | 7 | 100%（35 / 35） | 100%（31 / 31） | – |
| `src/compiler/create-compiler.js` | `compile`（18） | 9,295 | 100%（32 / 32） | 100%（31 / 31） | – |
| `src/compiler/directives/model.js` | `genComponentModel`（6） | 2,026 | 100%（9 / 9） | 100%（6 / 6） | – |
| `src/compiler/helpers.js` | `addHandler`（73） | 25,834 | 100%（36 / 36） | 100%（37 / 37） | – |
| `src/compiler/parser/index.js` | `createASTElement`（60） | 63,369 | 100%（9 / 9） | – | – |
| `src/compiler/parser/index.js` | `chars（parse 的文本回调）`（322） | 31,849 | 100%（36 / 36） | 96%（48 / 50） | 341 |
| `src/compiler/parser/index.js` | `comment（parse 的注释回调）`（393） | 10 | 100%（9 / 9） | 100%（6 / 6） | – |
| `src/compiler/parser/index.js` | `matchForAlias`（530） | 6,665 | 100%（16 / 16） | 100%（11 / 11） | – |
| `src/compiler/parser/index.js` | `matchModifiers`（556） | 46,435 | 100%（1 / 1） | – | – |
| `src/compiler/parser/index.js` | `stripModifiers`（560） | 10,827 | 100%（2 / 2） | – | – |
| `src/compiler/parser/index.js` | `parseFor`（565） | 6,665 | 100%（14 / 14） | 100%（6 / 6） | – |
| `src/compiler/parser/index.js` | `processAttrs`（814） | 60,279 | 100%（62 / 62） | 100%（65 / 65） | – |
| `src/compiler/parser/index.js` | `parseModifiers`（962） | 46,435 | 100%（6 / 6） | 100%（2 / 2） | – |
| `src/compiler/parser/text-parser.js` | `findInterpolation`（24） | 56,597 | 100%（26 / 26） | 100%（20 / 20） | – |
| `src/compiler/parser/text-parser.js` | `parseText`（75） | 46,536 | 100%（24 / 24） | 100%（10 / 10） | – |
| `src/compiler/to-function.js` | `compileToFunctions`（24） | 1,695 | 100%（28 / 28） | 100%（22 / 22） | – |
| `src/core/util/options.js` | `mergeOptions`（389） | 1,705 | 100%（23 / 23） | 100%（18 / 18） | – |
| `src/platforms/web/compiler/directives/model.js` | `genDefaultModel`（127） | 2,459 | 100%（22 / 22） | 100%（30 / 30） | – |
| `src/platforms/web/entry-runtime-with-compiler.js` | `$mount`（18） | 1,579 | 100%（24 / 24） | 100%（32 / 32） | – |
| `src/platforms/weex/compiler/directives/model.js` | `genDefaultModel`（17） | 1,484 | 87.5%（7 / 8） | 75%（6 / 8） | 24、27、28 |
| `src/server/optimizing-compiler/optimizer.js` | `pushGroup`（79） | 4,960 | 100%（13 / 13） | 100%（2 / 2） | – |
| `src/shared/util.js` | `isObjectPrototypeKey`（156） | 88,145 | 100%（6 / 6） | 100%（4 / 4） | – |
| `src/shared/util.js` | `getOption`（168） | 9,213 | 100%（1 / 1） | 100%（2 / 2） | – |
| `src/shared/util.js` | `extendOptions`（176） | 20,507 | 100%（4 / 4） | 100%（2 / 2） | – |

### 4.4 改动行上的分支

每个判断的各个走向在全量单测中的执行次数（#0 一般为条件成立 / 左操作数，#1 为条件不成立 / 右操作数）：

| 文件 | 行 | 类型 | 各走向执行次数 |
| --- | ---: | --- | --- |
| `src/compiler/codegen/events.js` | 106 | binary-expr | #0：23,432，#1：23,374 |
| `src/compiler/codegen/events.js` | 107 | if | #0：20,756，#1：2,133 |
| `src/compiler/codegen/events.js` | 107 | binary-expr | #0：22,889，#1：22,831 |
| `src/compiler/codegen/events.js` | 109 | cond-expr | #0：2,064，#1：69 |
| `src/compiler/codegen/events.js` | 111 | cond-expr | #0：1,714，#1：419 |
| `src/compiler/codegen/events.js` | 111 | binary-expr | #0：2,133，#1：1,714 |
| `src/compiler/codegen/events.js` | 145 | if | #0：4,954，#1：4,602 |
| `src/compiler/codegen/events.js` | 148 | if | #0：6，#1：4,948 |
| `src/compiler/codegen/events.js` | 201 | cond-expr | #0：1,554，#1：1,534 |
| `src/compiler/codegen/events.js` | 202 | cond-expr | #0：1,554，#1：1,534 |
| `src/compiler/create-compiler.js` | 31 | if | #0：767，#1：1,490 |
| `src/compiler/create-compiler.js` | 31 | binary-expr | #0：2,257，#1：2,253 |
| `src/compiler/create-compiler.js` | 50 | if | #0：3，#1：2,254 |
| `src/compiler/create-compiler.js` | 52 | binary-expr | #0：3，#1：2 |
| `src/compiler/create-compiler.js` | 56 | if | #0：3，#1：2,254 |
| `src/compiler/create-compiler.js` | 58 | binary-expr | #0：3，#1：2 |
| `src/compiler/create-compiler.js` | 64 | if | #0：3,837，#1：492 |
| `src/compiler/create-compiler.js` | 64 | binary-expr | #0：4,329，#1：4,320，#2：4,309 |
| `src/compiler/directives/model.js` | 12 | binary-expr | #0：2,026，#1：2,024 |
| `src/compiler/helpers.js` | 83 | binary-expr | #0：25,834，#1：17,776 |
| `src/compiler/helpers.js` | 135 | binary-expr | #0：1,521，#1：1,521 |
| `src/compiler/helpers.js` | 137 | binary-expr | #0：24,313，#1：18,327 |
| `src/compiler/helpers.js` | 146 | if | #0：8,058，#1：17,776 |
| `src/compiler/parser/index.js` | 534 | if | #0：72,618，#1：20,924 |
| `src/compiler/parser/index.js` | 539 | binary-expr | #0：45,751，#1：44,790 |
| `src/compiler/parser/index.js` | 541 | if | #0：1,816，#1：19,108 |
| `src/compiler/parser/index.js` | 541 | binary-expr | #0：20,924，#1：6,902，#2：14,431 |
| `src/compiler/parser/index.js` | 543 | binary-expr | #0：1,860，#1：1,831 |
| `src/compiler/parser/index.js` | 827 | binary-expr | #0：6，#1：4 |
| `src/compiler/parser/text-parser.js` | 36 | if | #0：14,871，#1：2,013 |
| `src/compiler/parser/text-parser.js` | 39 | if | #0：10,061，#1：180,003 |
| `src/compiler/parser/text-parser.js` | 39 | binary-expr | #0：190,064，#1：175,193 |
| `src/compiler/parser/text-parser.js` | 42 | if | #0：3,180，#1：176,823 |
| `src/compiler/parser/text-parser.js` | 46 | if | #0：1,889，#1：174,934 |
| `src/compiler/parser/text-parser.js` | 48 | if | #0：2,200，#1：172,734 |
| `src/compiler/parser/text-parser.js` | 49 | if | #0：1,132，#1：1,068 |
| `src/compiler/parser/text-parser.js` | 49 | binary-expr | #0：2,200，#1：1,182 |
| `src/compiler/parser/text-parser.js` | 55 | if | #0：562，#1：172,172 |
| `src/compiler/parser/text-parser.js` | 55 | binary-expr | #0：172,734，#1：172,172 |
| `src/compiler/parser/text-parser.js` | 82 | cond-expr | #0：4,378，#1：42,158 |
| `src/compiler/parser/text-parser.js` | 83 | cond-expr | #0：4,378，#1：42,158 |
| `src/compiler/parser/text-parser.js` | 86 | if | #0：36,855，#1：9,681 |
| `src/core/util/options.js` | 427 | if | #0：6,967，#1：1 |
| `src/core/util/options.js` | 432 | if | #0：3,727，#1：589 |
| `src/core/util/options.js` | 432 | binary-expr | #0：4,316，#1：3,742 |
| `src/platforms/web/compiler/directives/model.js` | 150 | binary-expr | #0：2,459，#1：1,444 |
| `src/platforms/weex/compiler/directives/model.js` | 23 | binary-expr | #0：1,484，#1：980 |
| `src/shared/util.js` | 158 | binary-expr | #0：101,310，#1：98,367 |
| `src/shared/util.js` | 159 | if | #0：75,865，#1：13,165 |
| `src/shared/util.js` | 169 | cond-expr | #0：5,488，#1：3,725 |
| `src/shared/util.js` | 178 | if | #0：60,552，#1：3,361 |

### 4.5 未覆盖代码说明

改动行中没有未覆盖的代码。改动所在函数里仍未覆盖的几处都是**未改动**的代码，原因如下：

| 位置 | 代码 | 原因 |
| --- | --- | --- |
| `src/compiler/codegen/events.js:132`、`:178` | `if (__WEEX__ && handler.params)` 的右操作数 | `__WEEX__` 是构建常量，web 构建（含单测）中为 `false`，右侧不会求值；源码已标注 `/* istanbul ignore if */`。weex 构建由 `test/weex` 覆盖（115 / 115 通过） |
| `src/compiler/codegen/index.js:32` | `options.isReservedTag \|\| no` 的右操作数 | 各平台的编译选项都提供 `isReservedTag`；与 2.6.15 相同 |
| `src/compiler/parser/index.js:341` | IE textarea placeholder 的判断 | 只在 IE 中成立，源码已标注 `/* istanbul ignore if */` |
| `src/platforms/weex/compiler/directives/model.js:24`、`:27`、`:28` | weex `v-model` 的 `lazy` / `trim` / `number` 分支 | karma 单测不包含 weex 编译器的 `v-model` 用例，由 `test/weex` 覆盖；改动的第 23 行已覆盖 |

整个文件层面未覆盖的其余代码（如 SSR 代码生成中的 `v-html` / `v-text` 子节点、weex style 的对象写法）与本次修改无关，属于仓库原有测试的覆盖情况。

### 4.6 统计口径

- 改动行：`git diff -U0 v2.6.15 -- src` 中新增或修改后的行（工作区新文件一侧的行号）。语句、行：起始行落在改动行上的语句；分支：判断条件或某个走向起始于改动行；函数：声明在改动行上的函数。
- 仓库原有的覆盖率配置（`karma.cover.config.js`、`npm run test:all:cover`）排除了 `src/platforms/weex/` 等目录，本报告的改动行统计**包含**改动的 weex 文件（`test:changed:cover` 只对改动文件插桩，不使用该排除列表）。4.1 中“全仓库”一行沿用原有口径，便于与 [`vue-2.6.16-unit-test-report.md`](./vue-2.6.16-unit-test-report.md) 对比。

## 5. 其他验证

| 检查项 | 结果 |
| --- | --- |
| ESLint（`src scripts test`）/ Flow | 0 error / 0 errors |
| 构建（`npm run build`，版本号 2.6.16） | 成功；`vue-template-compiler` 与 weex 编译器构建产物上，137 个键两种污染下 web / SSR / weex 生成代码与未污染时完全相同（2.6.15 的构建全部有影响，其中 4 个键注入代码） |
| SSR 测试（`test/ssr`，重新构建后） | 155 specs, 0 failures |
| Weex 测试（`npm run test:weex`，从源码构建 weex 后运行，产物随后恢复） | 115 specs, 0 failures |
| 编译输出 | 200,000 组随机模板（插值、`v-for`、事件处理表达式、修饰符、动态参数、`v-model`，随机分隔符）的 web / SSR 完整编译结果与 2.6.15 构建逐字节一致 |
| 编译耗时（2,000 次 web + 2,000 次 SSR 编译，交替 20 轮中位数） | 2.6.15：380 ms；2.6.16：386 ms（约 +1%）。小模板中带事件处理的约 +20%，其余 ±6% 以内 |
| 浏览器演示（Chrome） | `CVE-2024-6783`：2.6.15 上 38 个中 19 个命中、2.6.16 上 38 / 38 安全，回归 3 / 3 通过；`CVE-2024-9506`：2.6.15 上 9 个中 4 个命中、2.6.16 上 9 / 9 安全，回归 5 / 5 通过 |

## 6. 复现

```powershell
# 修改点覆盖率（同时运行全量单元测试），结果在 test-results/coverage/changed/
npm run test:changed:cover -- --base v2.6.15

# 只跑安全用例
$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js
```

输出目录 `test-results/` 不入库：`coverage/changed/changed-coverage.md` 为本报告第 4 节的原始表格，`coverage/changed/html/index.html` 可逐行查看改动文件的覆盖情况；本版本用例扩充前 / 后的结果归档在 `test-results/v2.6.16-baseline/`、`test-results/v2.6.16/`。

## 附录：安全用例明细

| # | 用例组 | 用例 | 2.6.15 | 2.6.16 |
| ---: | --- | --- | --- | --- |
| 1 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.staticClass | ✔ | ✔ |
| 2 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.staticClass | ✔ | ✔ |
| 3 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.staticClass | ✔ | ✔ |
| 4 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.staticClass must not execute code when mounting | ✔ | ✔ |
| 5 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.staticStyle | ✔ | ✔ |
| 6 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.staticStyle | ✔ | ✔ |
| 7 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.staticStyle | ✔ | ✔ |
| 8 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.staticStyle must not execute code when mounting | ✔ | ✔ |
| 9 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.classBinding | ✔ | ✔ |
| 10 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.classBinding | ✔ | ✔ |
| 11 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.classBinding | ✔ | ✔ |
| 12 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.classBinding must not execute code when mounting | ✔ | ✔ |
| 13 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.styleBinding | ✔ | ✔ |
| 14 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.styleBinding | ✔ | ✔ |
| 15 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.styleBinding | ✔ | ✔ |
| 16 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.styleBinding must not execute code when mounting | ✔ | ✔ |
| 17 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.v-if | ✔ | ✔ |
| 18 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.v-if | ✔ | ✔ |
| 19 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.v-if | ✔ | ✔ |
| 20 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.v-if must not execute code when mounting | ✔ | ✔ |
| 21 | CVE-2024-6783: prototype pollution -> XSS in template compiler | web compiler should ignore polluted Object.prototype.:key | ✔ | ✔ |
| 22 | CVE-2024-6783: prototype pollution -> XSS in template compiler | ssr optimizing compiler should ignore polluted Object.prototype.:key | ✔ | ✔ |
| 23 | CVE-2024-6783: prototype pollution -> XSS in template compiler | weex compiler should ignore polluted Object.prototype.:key | ✔ | ✔ |
| 24 | CVE-2024-6783: prototype pollution -> XSS in template compiler | polluted Object.prototype.:key must not execute code when mounting | ✔ | ✔ |
| 25 | CVE-2024-6783: prototype pollution -> XSS in template compiler | should still generate own class / style data normally | ✔ | ✔ |
| 26 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.staticClass | ✖ | ✔ |
| 27 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.staticClass | ✖ | ✔ |
| 28 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.staticClass | ✖ | ✔ |
| 29 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.staticClass must not execute code when mounting | ✖ | ✔ |
| 30 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.staticStyle | ✖ | ✔ |
| 31 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.staticStyle | ✖ | ✔ |
| 32 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.staticStyle | ✖ | ✔ |
| 33 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.staticStyle must not execute code when mounting | ✖ | ✔ |
| 34 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.classBinding | ✖ | ✔ |
| 35 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.classBinding | ✖ | ✔ |
| 36 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.classBinding | ✖ | ✔ |
| 37 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.classBinding must not execute code when mounting | ✖ | ✔ |
| 38 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.styleBinding | ✖ | ✔ |
| 39 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.styleBinding | ✖ | ✔ |
| 40 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.styleBinding | ✖ | ✔ |
| 41 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.styleBinding must not execute code when mounting | ✖ | ✔ |
| 42 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.key | ✖ | ✔ |
| 43 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.key | ✖ | ✔ |
| 44 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.key | ✖ | ✔ |
| 45 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.key must not execute code when mounting | ✖ | ✔ |
| 46 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.component | ✖ | ✔ |
| 47 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.component | ✖ | ✔ |
| 48 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.component | ✖ | ✔ |
| 49 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.component must not execute code when mounting | ✖ | ✔ |
| 50 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.slotScope | ✖ | ✔ |
| 51 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.slotScope | ✖ | ✔ |
| 52 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.slotScope | ✖ | ✔ |
| 53 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.slotScope must not execute code when mounting | ✖ | ✔ |
| 54 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.v-if | ✔ | ✔ |
| 55 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.v-if | ✔ | ✔ |
| 56 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.v-if | ✔ | ✔ |
| 57 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.v-if must not execute code when mounting | ✔ | ✔ |
| 58 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should ignore enumerable Object.prototype.:key | ✔ | ✔ |
| 59 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should ignore enumerable Object.prototype.:key | ✔ | ✔ |
| 60 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should ignore enumerable Object.prototype.:key | ✔ | ✔ |
| 61 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | enumerable Object.prototype.:key must not execute code when mounting | ✔ | ✔ |
| 62 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should not copy enumerable Object.prototype.value through v-for | ✔ | ✔ |
| 63 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should not copy enumerable Object.prototype.value through v-for | ✔ | ✔ |
| 64 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should not copy enumerable Object.prototype.value through v-for | ✔ | ✔ |
| 65 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should not copy enumerable Object.prototype.alias through v-for | ✔ | ✔ |
| 66 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should not copy enumerable Object.prototype.alias through v-for | ✔ | ✔ |
| 67 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should not copy enumerable Object.prototype.alias through v-for | ✔ | ✔ |
| 68 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler should not copy enumerable Object.prototype.iterator1 through v-for | ✖ | ✔ |
| 69 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler should not copy enumerable Object.prototype.iterator1 through v-for | ✖ | ✔ |
| 70 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler should not copy enumerable Object.prototype.iterator1 through v-for | ✖ | ✔ |
| 71 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore enumerable Object.prototype.enter | ✖ | ✔ |
| 72 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore enumerable Object.prototype.enter | ✔ | ✔ |
| 73 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore enumerable Object.prototype.enter | ✖ | ✔ |
| 74 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore enumerable Object.prototype.foo | ✖ | ✔ |
| 75 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore enumerable Object.prototype.foo | ✔ | ✔ |
| 76 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore enumerable Object.prototype.foo | ✖ | ✔ |
| 77 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore enumerable Object.prototype.click | ✖ | ✔ |
| 78 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore enumerable Object.prototype.click | ✔ | ✔ |
| 79 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore enumerable Object.prototype.click | ✖ | ✔ |
| 80 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore enumerable Object.prototype.value | ✖ | ✔ |
| 81 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore enumerable Object.prototype.value | ✔ | ✔ |
| 82 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore enumerable Object.prototype.value | ✖ | ✔ |
| 83 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore non-enumerable Object.prototype.enter | ✖ | ✔ |
| 84 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore non-enumerable Object.prototype.enter | ✔ | ✔ |
| 85 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore non-enumerable Object.prototype.enter | ✖ | ✔ |
| 86 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore non-enumerable Object.prototype.foo | ✖ | ✔ |
| 87 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore non-enumerable Object.prototype.foo | ✔ | ✔ |
| 88 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore non-enumerable Object.prototype.foo | ✖ | ✔ |
| 89 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore non-enumerable Object.prototype.click | ✖ | ✔ |
| 90 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore non-enumerable Object.prototype.click | ✔ | ✔ |
| 91 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore non-enumerable Object.prototype.click | ✖ | ✔ |
| 92 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | web compiler event handlers should ignore non-enumerable Object.prototype.value | ✔ | ✔ |
| 93 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | ssr optimizing compiler event handlers should ignore non-enumerable Object.prototype.value | ✔ | ✔ |
| 94 | CVE-2024-6783: enumerable prototype pollution (plain assignment) | weex compiler event handlers should ignore non-enumerable Object.prototype.value | ✔ | ✔ |
| 95 | CVE-2024-6783: AST objects have no prototype | elements and their attribute maps (web compiler, outputSourceRange) | ✔ | ✔ |
| 96 | CVE-2024-6783: AST objects have no prototype | event and modifier objects | ✖ | ✔ |
| 97 | CVE-2024-6783: AST objects have no prototype | text, interpolation and comment nodes | ✖ | ✔ |
| 98 | CVE-2024-6783: AST objects have no prototype | template groups created by the ssr optimizer | ✔ | ✔ |
| 99 | CVE-2024-6783: AST objects have no prototype | enumerable pollution is not copied onto AST elements | ✖ | ✔ |
| 100 | CVE-2024-6783: regression of class / style / event code generation | weex compiler keeps own class / style data | ✔ | ✔ |
| 101 | CVE-2024-6783: regression of class / style / event code generation | weex compiler keeps interpolated class / style (deprecated syntax) | ✔ | ✔ |
| 102 | CVE-2024-6783: regression of class / style / event code generation | weex compiler generates no class / style data for plain elements | ✔ | ✔ |
| 103 | CVE-2024-6783: regression of class / style / event code generation | ssr compiler keeps class / style bindings and v-show | ✔ | ✔ |
| 104 | CVE-2024-6783: regression of class / style / event code generation | ssr compiler with only dynamic class / style | ✔ | ✔ |
| 105 | CVE-2024-6783: regression of class / style / event code generation | ssr compiler keeps v-bind object, v-bind.prop object and scopeId | ✔ | ✔ |
| 106 | CVE-2024-6783: regression of class / style / event code generation | event modifiers and key aliases are still generated | ✔ | ✔ |
| 107 | CVE-2024-6783: regression of class / style / event code generation | native events and v-for aliases are still generated | ✔ | ✔ |
| 108 | CVE-2024-6783: pollution sweep over all compiler-read keys | web compiler: no enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 109 | CVE-2024-6783: pollution sweep over all compiler-read keys | ssr optimizing compiler: no enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 110 | CVE-2024-6783: pollution sweep over all compiler-read keys | weex compiler: no enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 111 | CVE-2024-6783: pollution sweep over all compiler-read keys | web compiler: no non-enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 112 | CVE-2024-6783: pollution sweep over all compiler-read keys | ssr optimizing compiler: no non-enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 113 | CVE-2024-6783: pollution sweep over all compiler-read keys | weex compiler: no non-enumerable polluted value is concatenated into generated code | ✖ | ✔ |
| 114 | CVE-2024-6783: pollution sweep over all compiler-read keys | web compiler: no enumerable polluted key changes the generated code | ✖ | ✔ |
| 115 | CVE-2024-6783: pollution sweep over all compiler-read keys | ssr optimizing compiler: no enumerable polluted key changes the generated code | ✖ | ✔ |
| 116 | CVE-2024-6783: pollution sweep over all compiler-read keys | weex compiler: no enumerable polluted key changes the generated code | ✖ | ✔ |
| 117 | CVE-2024-6783: pollution sweep over all compiler-read keys | web compiler: no non-enumerable polluted key changes the generated code | ✖ | ✔ |
| 118 | CVE-2024-6783: pollution sweep over all compiler-read keys | ssr optimizing compiler: no non-enumerable polluted key changes the generated code | ✖ | ✔ |
| 119 | CVE-2024-6783: pollution sweep over all compiler-read keys | weex compiler: no non-enumerable polluted key changes the generated code | ✖ | ✔ |
| 120 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.delimiters does not change the generated code | ✖ | ✔ |
| 121 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.scopeId does not change the generated code | ✖ | ✔ |
| 122 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.comments does not change the generated code | ✖ | ✔ |
| 123 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.whitespace does not change the generated code | ✖ | ✔ |
| 124 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.preserveWhitespace does not change the generated code | ✖ | ✔ |
| 125 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.outputSourceRange does not change the generated code | ✖ | ✔ |
| 126 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.modules does not change the generated code | ✖ | ✔ |
| 127 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.directives does not change the generated code | ✖ | ✔ |
| 128 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.isReservedTag does not change the generated code | ✖ | ✔ |
| 129 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.isPreTag does not change the generated code | ✖ | ✔ |
| 130 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.isUnaryTag does not change the generated code | ✖ | ✔ |
| 131 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.mustUseProp does not change the generated code | ✖ | ✔ |
| 132 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.canBeLeftOpenTag does not change the generated code | ✖ | ✔ |
| 133 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.getTagNamespace does not change the generated code | ✖ | ✔ |
| 134 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.expectHTML does not change the generated code | ✖ | ✔ |
| 135 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.staticKeys does not change the generated code | ✖ | ✔ |
| 136 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.shouldDecodeNewlines does not change the generated code | ✖ | ✔ |
| 137 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.shouldDecodeNewlinesForHref does not change the generated code | ✖ | ✔ |
| 138 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.shouldKeepComment does not change the generated code | ✖ | ✔ |
| 139 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.warn does not change the generated code | ✖ | ✔ |
| 140 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.isFromDOM does not change the generated code | ✖ | ✔ |
| 141 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.ssrOptimizability does not change the generated code | ✖ | ✔ |
| 142 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.native does not change the generated code | ✖ | ✔ |
| 143 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.right does not change the generated code | ✖ | ✔ |
| 144 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.middle does not change the generated code | ✖ | ✔ |
| 145 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.capture does not change the generated code | ✖ | ✔ |
| 146 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.once does not change the generated code | ✖ | ✔ |
| 147 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.passive does not change the generated code | ✖ | ✔ |
| 148 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.prevent does not change the generated code | ✖ | ✔ |
| 149 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.stop does not change the generated code | ✖ | ✔ |
| 150 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.self does not change the generated code | ✖ | ✔ |
| 151 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.exact does not change the generated code | ✖ | ✔ |
| 152 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.enter does not change the generated code | ✖ | ✔ |
| 153 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.modifiers does not change the generated code | ✖ | ✔ |
| 154 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.params does not change the generated code | ✖ | ✔ |
| 155 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | web compiler: Object.prototype.foo does not change the generated code | ✖ | ✔ |
| 156 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.delimiters does not change the generated code | ✖ | ✔ |
| 157 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.scopeId does not change the generated code | ✖ | ✔ |
| 158 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.comments does not change the generated code | ✖ | ✔ |
| 159 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.whitespace does not change the generated code | ✖ | ✔ |
| 160 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.preserveWhitespace does not change the generated code | ✖ | ✔ |
| 161 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.outputSourceRange does not change the generated code | ✖ | ✔ |
| 162 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.modules does not change the generated code | ✖ | ✔ |
| 163 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.directives does not change the generated code | ✖ | ✔ |
| 164 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.isReservedTag does not change the generated code | ✖ | ✔ |
| 165 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.isPreTag does not change the generated code | ✖ | ✔ |
| 166 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.isUnaryTag does not change the generated code | ✖ | ✔ |
| 167 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.mustUseProp does not change the generated code | ✖ | ✔ |
| 168 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.canBeLeftOpenTag does not change the generated code | ✖ | ✔ |
| 169 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.getTagNamespace does not change the generated code | ✖ | ✔ |
| 170 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.expectHTML does not change the generated code | ✖ | ✔ |
| 171 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.staticKeys does not change the generated code | ✖ | ✔ |
| 172 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.shouldDecodeNewlines does not change the generated code | ✖ | ✔ |
| 173 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.shouldDecodeNewlinesForHref does not change the generated code | ✖ | ✔ |
| 174 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.shouldKeepComment does not change the generated code | ✖ | ✔ |
| 175 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.warn does not change the generated code | ✖ | ✔ |
| 176 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.isFromDOM does not change the generated code | ✖ | ✔ |
| 177 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.ssrOptimizability does not change the generated code | ✖ | ✔ |
| 178 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.native does not change the generated code | ✖ | ✔ |
| 179 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.right does not change the generated code | ✖ | ✔ |
| 180 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.middle does not change the generated code | ✖ | ✔ |
| 181 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.capture does not change the generated code | ✖ | ✔ |
| 182 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.once does not change the generated code | ✖ | ✔ |
| 183 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.passive does not change the generated code | ✖ | ✔ |
| 184 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.prevent does not change the generated code | ✖ | ✔ |
| 185 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.stop does not change the generated code | ✖ | ✔ |
| 186 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.self does not change the generated code | ✖ | ✔ |
| 187 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.exact does not change the generated code | ✖ | ✔ |
| 188 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.enter does not change the generated code | ✖ | ✔ |
| 189 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.modifiers does not change the generated code | ✖ | ✔ |
| 190 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.params does not change the generated code | ✖ | ✔ |
| 191 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | ssr optimizing compiler: Object.prototype.foo does not change the generated code | ✖ | ✔ |
| 192 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.delimiters does not change the generated code | ✖ | ✔ |
| 193 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.scopeId does not change the generated code | ✖ | ✔ |
| 194 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.comments does not change the generated code | ✖ | ✔ |
| 195 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.whitespace does not change the generated code | ✖ | ✔ |
| 196 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.preserveWhitespace does not change the generated code | ✖ | ✔ |
| 197 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.outputSourceRange does not change the generated code | ✖ | ✔ |
| 198 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.modules does not change the generated code | ✖ | ✔ |
| 199 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.directives does not change the generated code | ✖ | ✔ |
| 200 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.isReservedTag does not change the generated code | ✖ | ✔ |
| 201 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.isPreTag does not change the generated code | ✖ | ✔ |
| 202 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.isUnaryTag does not change the generated code | ✖ | ✔ |
| 203 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.mustUseProp does not change the generated code | ✖ | ✔ |
| 204 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.canBeLeftOpenTag does not change the generated code | ✖ | ✔ |
| 205 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.getTagNamespace does not change the generated code | ✖ | ✔ |
| 206 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.expectHTML does not change the generated code | ✖ | ✔ |
| 207 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.staticKeys does not change the generated code | ✖ | ✔ |
| 208 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.shouldDecodeNewlines does not change the generated code | ✖ | ✔ |
| 209 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.shouldDecodeNewlinesForHref does not change the generated code | ✖ | ✔ |
| 210 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.shouldKeepComment does not change the generated code | ✖ | ✔ |
| 211 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.warn does not change the generated code | ✖ | ✔ |
| 212 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.isFromDOM does not change the generated code | ✖ | ✔ |
| 213 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.ssrOptimizability does not change the generated code | ✖ | ✔ |
| 214 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.native does not change the generated code | ✖ | ✔ |
| 215 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.right does not change the generated code | ✖ | ✔ |
| 216 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.middle does not change the generated code | ✖ | ✔ |
| 217 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.capture does not change the generated code | ✖ | ✔ |
| 218 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.once does not change the generated code | ✖ | ✔ |
| 219 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.passive does not change the generated code | ✖ | ✔ |
| 220 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.prevent does not change the generated code | ✖ | ✔ |
| 221 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.stop does not change the generated code | ✖ | ✔ |
| 222 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.self does not change the generated code | ✖ | ✔ |
| 223 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.exact does not change the generated code | ✖ | ✔ |
| 224 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.enter does not change the generated code | ✖ | ✔ |
| 225 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.modifiers does not change the generated code | ✖ | ✔ |
| 226 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.params does not change the generated code | ✖ | ✔ |
| 227 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | weex compiler: Object.prototype.foo does not change the generated code | ✖ | ✔ |
| 228 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.delimiters does not change the generated code | ✖ | ✔ |
| 229 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.scopeId does not change the generated code | ✖ | ✔ |
| 230 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.comments does not change the generated code | ✖ | ✔ |
| 231 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.whitespace does not change the generated code | ✖ | ✔ |
| 232 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.preserveWhitespace does not change the generated code | ✖ | ✔ |
| 233 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.outputSourceRange does not change the generated code | ✖ | ✔ |
| 234 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.modules does not change the generated code | ✖ | ✔ |
| 235 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.directives does not change the generated code | ✖ | ✔ |
| 236 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.isReservedTag does not change the generated code | ✖ | ✔ |
| 237 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.isPreTag does not change the generated code | ✖ | ✔ |
| 238 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.isUnaryTag does not change the generated code | ✖ | ✔ |
| 239 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.mustUseProp does not change the generated code | ✖ | ✔ |
| 240 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.canBeLeftOpenTag does not change the generated code | ✖ | ✔ |
| 241 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.getTagNamespace does not change the generated code | ✖ | ✔ |
| 242 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.expectHTML does not change the generated code | ✖ | ✔ |
| 243 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.staticKeys does not change the generated code | ✖ | ✔ |
| 244 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.shouldDecodeNewlines does not change the generated code | ✖ | ✔ |
| 245 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.shouldDecodeNewlinesForHref does not change the generated code | ✖ | ✔ |
| 246 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.shouldKeepComment does not change the generated code | ✖ | ✔ |
| 247 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.warn does not change the generated code | ✖ | ✔ |
| 248 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.isFromDOM does not change the generated code | ✖ | ✔ |
| 249 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.ssrOptimizability does not change the generated code | ✖ | ✔ |
| 250 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.native does not change the generated code | ✖ | ✔ |
| 251 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.right does not change the generated code | ✖ | ✔ |
| 252 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.middle does not change the generated code | ✖ | ✔ |
| 253 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.capture does not change the generated code | ✖ | ✔ |
| 254 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.once does not change the generated code | ✖ | ✔ |
| 255 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.passive does not change the generated code | ✖ | ✔ |
| 256 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.prevent does not change the generated code | ✖ | ✔ |
| 257 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.stop does not change the generated code | ✖ | ✔ |
| 258 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.self does not change the generated code | ✖ | ✔ |
| 259 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.exact does not change the generated code | ✖ | ✔ |
| 260 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.enter does not change the generated code | ✖ | ✔ |
| 261 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.modifiers does not change the generated code | ✖ | ✔ |
| 262 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.params does not change the generated code | ✖ | ✔ |
| 263 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | compileToFunctions (Vue.compile): Object.prototype.foo does not change the generated code | ✖ | ✔ |
| 264 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | polluted delimiters must not turn text into code when mounting | ✖ | ✔ |
| 265 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | merged component options do not take keys from Object.prototype | ✖ | ✔ |
| 266 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | options of extended components do not take keys from Object.prototype | ✖ | ✔ |
| 267 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | polluted comments does not keep template comments when mounting | ✖ | ✔ |
| 268 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | own and inherited (non Object.prototype) options still work | ✔ | ✔ |
| 269 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | custom modules and directives work when the base options have none | ✔ | ✔ |
| 270 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | .prop shorthand ignores enumerable polluted modifiers | ✖ | ✔ |
| 271 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | .prop shorthand ignores non-enumerable polluted modifiers | ✖ | ✔ |
| 272 | CVE-2024-6783: compiler options and event defaults ignore Object.prototype | event handlers and empty modifiers have no prototype | ✖ | ✔ |
| 273 | CVE-2024-9506: ReDoS in parseHTML | unclosed <script> followed by many "<" should be parsed in linear time | ✔ | ✔ |
| 274 | CVE-2024-9506: ReDoS in parseHTML | unclosed <style> followed by many "<" should be parsed in linear time | ✔ | ✔ |
| 275 | CVE-2024-9506: ReDoS in parseHTML | unclosed <textarea> followed by many "<" should be parsed in linear time | ✔ | ✔ |
| 276 | CVE-2024-9506: ReDoS in parseHTML | many "</textarea" without ">" should be parsed in linear time | ✔ | ✔ |
| 277 | CVE-2024-9506: ReDoS in parseHTML | many "</script" without ">" should be parsed in linear time | ✔ | ✔ |
| 278 | CVE-2024-9506: ReDoS in parseHTML | many upper-case "</SCRIPT" without ">" should be parsed in linear time | ✔ | ✔ |
| 279 | CVE-2024-9506: ReDoS in parseHTML | many "</" inside <script> should be parsed in linear time | ✔ | ✔ |
| 280 | CVE-2024-9506: ReDoS in parseHTML | many "</style" without ">" should be parsed in linear time | ✔ | ✔ |
| 281 | CVE-2024-9506: ReDoS in parseHTML | many upper-case "</STYLE" without ">" should be parsed in linear time | ✔ | ✔ |
| 282 | CVE-2024-9506: ReDoS in parseHTML | many "</" inside <style> should be parsed in linear time | ✔ | ✔ |
| 283 | CVE-2024-9506: ReDoS in parseHTML | many "</textarea" without ">" should be parsed in linear time | ✔ | ✔ |
| 284 | CVE-2024-9506: ReDoS in parseHTML | many upper-case "</TEXTAREA" without ">" should be parsed in linear time | ✔ | ✔ |
| 285 | CVE-2024-9506: ReDoS in parseHTML | many "</" inside <textarea> should be parsed in linear time | ✔ | ✔ |
| 286 | CVE-2024-9506: ReDoS in parseHTML | full compile of malicious template should not hang | ✔ | ✔ |
| 287 | CVE-2024-9506: ReDoS in parseHTML › behavior of stacked-tag parsing stays unchanged | case-insensitive end tag with trailing whitespace/attrs | ✔ | ✔ |
| 288 | CVE-2024-9506: ReDoS in parseHTML › behavior of stacked-tag parsing stays unchanged | first matching end tag wins, content may contain "<" | ✔ | ✔ |
| 289 | CVE-2024-9506: ReDoS in parseHTML › behavior of stacked-tag parsing stays unchanged | textarea ignores first newline | ✔ | ✔ |
| 290 | CVE-2024-9506: ReDoS in parseHTML › behavior of stacked-tag parsing stays unchanged | unclosed stacked tag keeps previous fallback behavior | ✔ | ✔ |
| 291 | CVE-2024-9506: ReDoS in parseHTML › same result as the 2.6.14 regex implementation (differential fuzzing) | <script>: 3000 random inputs | ✔ | ✔ |
| 292 | CVE-2024-9506: ReDoS in parseHTML › same result as the 2.6.14 regex implementation (differential fuzzing) | <style>: 3000 random inputs | ✔ | ✔ |
| 293 | CVE-2024-9506: ReDoS in parseHTML › same result as the 2.6.14 regex implementation (differential fuzzing) | <textarea>: 3000 random inputs | ✔ | ✔ |
| 294 | CVE-2024-9506: ReDoS in parseHTML › same result as the 2.6.14 regex implementation (differential fuzzing) | textarea: second leading newline is also removed, as in 2.6.14 | ✔ | ✔ |
| 295 | CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | skips conditional comments and doctype | ✔ | ✔ |
| 296 | CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | treats the rest of the template after an unterminated conditional comment as text | ✔ | ✔ |
| 297 | CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | closes <p> before a non-phrasing tag and re-opened left-open tags | ✔ | ✔ |
| 298 | CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | treats stray </br> and </p> like the browser does | ✔ | ✔ |
| 299 | CVE-2024-9506: ReDoS in parseHTML › other parseHTML paths stay unchanged | works without start / end / chars callbacks | ✔ | ✔ |
| 300 | CVE-2024-9506: other super-linear regexes in the template compiler | v-for with long whitespace and no "in" / "of" is compiled in linear time | ✖ | ✔ |
| 301 | CVE-2024-9506: other super-linear regexes in the template compiler | v-for with many "in" but no whitespace after them is compiled in linear time | ✖ | ✔ |
| 302 | CVE-2024-9506: other super-linear regexes in the template compiler | many unclosed "{{" are compiled in linear time | ✖ | ✔ |
| 303 | CVE-2024-9506: other super-linear regexes in the template compiler | many unclosed custom delimiters are compiled in linear time | ✖ | ✔ |
| 304 | CVE-2024-9506: other super-linear regexes in the template compiler | event handler with many "(" is compiled in linear time | ✖ | ✔ |
| 305 | CVE-2024-9506: other super-linear regexes in the template compiler | event name with many modifiers is compiled in linear time | ✖ | ✔ |
| 306 | CVE-2024-9506: other super-linear regexes in the template compiler | .prop shorthand with many modifiers is parsed in linear time and keeps its result | ✖ | ✔ |
| 307 | CVE-2024-9506: other super-linear regexes in the template compiler | non-string text is converted to a string like the regex did (weex recycle-list bindings) | ✔ | ✔ |
| 308 | CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | text interpolation: 5000 random inputs | ✔ | ✔ |
| 309 | CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | text interpolation keeps the expression source: 5000 random inputs | ✔ | ✔ |
| 310 | CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | v-for expression: 5000 random inputs | ✔ | ✔ |
| 311 | CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | directive modifiers and argument: 5000 random inputs | ✔ | ✔ |
| 312 | CVE-2024-9506: other super-linear regexes in the template compiler › same results as the 2.6.14 regexes (differential fuzzing) | event handler invocation detection: 5000 random inputs | ✔ | ✔ |
