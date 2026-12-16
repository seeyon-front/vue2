# 安全漏洞修复日志

本仓库 `seeyon-front/vue2` fork 自 [vuejs/vue](https://github.com/vuejs/vue) 的 **v2.6.14**（提交 `65a333fc`），只用于修复 Vue 2.6 的安全漏洞，不增加新功能。修复流程见 [`SPEC.md`](./SPEC.md)。

| 项目 | 内容 |
| --- | --- |
| 当前版本 | `vue@2.6.15`（分支 `v2.6.15`） |
| 已修复漏洞 | 2 个：CVE-2024-6783、CVE-2024-9506 |
| 测试报告 | `test-results/{CVE}-report.md`；各版本全量单元测试 `test-results/vue-2.6.X-unit-test-report.md` |
| 补丁 / 演示 | `patches/{CVE}.patch`；浏览器演示 [`demo/`](./demo/README.md) |

## 修复时间线

最新的在最上面。

| 修复日期 | 版本（分支） | CVE | 漏洞 | 严重性 | 修复提交 | 测试报告 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-09 | 2.6.15（`v2.6.15`） | [CVE-2024-9506](#cve-2024-9506parsehtml-低效正则导致-redos) | parseHTML 低效正则导致 ReDoS | 低（CVSS 4.0：2.9） | `511e4737` | [报告](./test-results/CVE-2024-9506-v2.6.15-report.md) |
| 2026-12-09 | 2.6.15（`v2.6.15`） | [CVE-2024-6783](#cve-2024-6783模板编译器原型污染导致-xss) | 模板编译器原型污染导致 XSS | 中（CVSS 3.1：4.2） | `6b5f0c25` | [报告](./test-results/CVE-2024-6783-v2.6.15-report.md) |

---

## 版本发布记录

### 2.6.15（2026-12-09，分支 `v2.6.15`）

修复 CVE-2024-6783、CVE-2024-9506。版本号 2.6.14 → 2.6.15，`package.json`、`packages/vue-template-compiler/package.json`、`packages/vue-server-renderer/package.json` 三处同步。

#### 结论速览

| CVE | 严重性 | 修复前 | 修复后 | 改动文件 |
| --- | --- | --- | --- | --- |
| CVE-2024-6783 | 中（CVSS 3.1：4.2） | 24 / 24 个漏洞触发用例命中，payload 在挂载时被执行 | 24 / 24 通过 | 7 个 |
| CVE-2024-9506 | 低（CVSS 4.0：2.9） | 5 / 5 个漏洞触发用例命中，单次解析 1.5s ~ 42.8s | 5 / 5 通过，解析 < 10ms | 1 个 |
| 回归 | – | 原有单元测试 1,301 / SSR 154 / Weex 115 通过 | 单元测试 1,330 / SSR 155 / Weex 115 **全部通过**，lint、flow、build 通过，性能无退化 | – |

#### 提交记录

分支 `v2.6.15`，基于 `main` 的 `65a333fc`：

| 提交 | 提交信息 | 内容 |
| --- | --- | --- |
| `4fc9aa66` | `chore(security): add security test tooling` | 安全用例入口与 karma 配置、`test:all` 本地单测（生成报告）、`.gitignore`、演示用未修复基线 `vue-2.6.14.js` |
| `6b5f0c25` | `fix(CVE-2024-6783): prevent prototype pollution XSS in template compiler` | 7 个源码文件 + 用例 + 补丁 + 演示 + 测试报告 |
| `511e4737` | `fix(CVE-2024-9506): avoid ReDoS when parsing unclosed plain-text tags` | `html-parser.js` + 用例 + 补丁 + 演示 + 测试报告 |
| `59792467` | `build: build 2.6.15` | 三处版本号 2.6.14 → 2.6.15、重新构建的产物、`vue-2.6.15.js`、2.6.15 全量单测报告、SPEC 与本日志 |
| `18d13e86` | `docs(security): rename release branch to v2.6.15` | 文档中的分支名改为 `v2.6.15` |

已快进合并到 `main`，`main` 与分支 `v2.6.15` 均已推送到 origin。按团队约定**不打标签**，以分支 `v2.6.x` 标识每次发布。

#### 验证结果

| 阶段 | 报告 | 结果 |
| --- | --- | --- |
| CVE-2024-6783 修复前后验证（步骤 3、5） | [`test-results/CVE-2024-6783-v2.6.15-report.md`](./test-results/CVE-2024-6783-v2.6.15-report.md) | 修复前 24 / 24 命中（payload 挂载时执行），修复后 24 / 24 安全；构建产物对比全部 clean |
| CVE-2024-9506 修复前后验证（步骤 3、5） | [`test-results/CVE-2024-9506-v2.6.15-report.md`](./test-results/CVE-2024-9506-v2.6.15-report.md) | 修复前 5 / 5 命中（1.8 ~ 6.2 秒），修复后 5 / 5 安全（几毫秒）；模糊测试 200,001 组一致 |
| 回归测试（步骤 6，两个 CVE 同批一起回归） | 两份 CVE 报告中的“回归测试”一节（内容相同） | 单元测试 1,330 / SSR 155 / Weex 115 全部通过；lint、flow、build 通过；性能无退化 |

复现命令：

```powershell
# 安全用例（修复前失败、修复后通过）
$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js
```

新增的测试相关文件：

| 文件 | 说明 |
| --- | --- |
| `test/unit/security/cve-2024-6783.spec.js` | CVE-2024-6783 用例 |
| `test/unit/security/cve-2024-9506.spec.js` | CVE-2024-9506 用例 |
| `test/unit/security/index.js` | 安全用例的 karma 入口 |
| `test/unit/security/karma.security.config.js` | 安全用例的 karma 配置（ChromeHeadless） |

这些用例同时也会被原有的全量入口 `test/unit/index.js` 自动收录，以后跑 `npm run test:unit` 时会一并执行。

##### 浏览器演示用例

把上述安全用例按 CVE 拆分，改写成可以直接双击打开的页面，所有文件平铺在 `demo/` 目录，见 [`demo/README.md`](./demo/README.md)。
同一个 CVE 的 `-vulnerable.html` 与 `-fixed.html` 引用同一个 `{CVE}-cases.js`，两个文件只有 Vue 的 `<script src>` 一行不同。

| 页面 | Vue 文件 | 实测结果（Chrome，2026-12-09） |
| --- | --- | --- |
| `demo/CVE-2024-6783-v2.6.15-vulnerable.html` | `vue-2.6.14.js`（未修复源码构建） | 12 个漏洞触发用例全部 **命中**，6 个挂载用例中注入代码各执行 2 次，弹出 alert；1 个回归用例通过 |
| `demo/CVE-2024-6783-v2.6.15-fixed.html` | `vue-2.6.15.js`（修复后源码构建） | 12 个漏洞触发用例全部 **安全**，回归用例通过，不弹 alert |
| `demo/CVE-2024-9506-v2.6.15-vulnerable.html` | `vue-2.6.14.js` | 5 个漏洞触发用例全部 **命中**，每个解析耗时数秒（前台约 2 ~ 5 秒），页面卡住，弹出 alert；4 个回归用例通过 |
| `demo/CVE-2024-9506-v2.6.15-fixed.html` | `vue-2.6.15.js` | 5 个漏洞触发用例全部 **安全**（解析 0 ~ 42 ms），4 个回归用例通过，不弹 alert |

浏览器版 `vue.js` 只包含 web 编译器，SSR 和 weex 编译器的用例只在 karma 测试中运行。

#### 决定事项

1. **提交信息格式**：漏洞修复提交写成 `fix({CVE 编号}): 描述`，每个 CVE 一个提交，修复代码、用例、补丁、演示、报告放在同一个提交中。
2. **构建产物一并提交**：本仓库把 `dist/*.js`、`packages/vue-template-compiler/*.js`、`packages/vue-server-renderer/*.js` 纳入版本管理，下游通过这些产物使用 Vue（例如 `vue-loader` 读取 `vue-template-compiler/build.js`），不重新构建补丁就不会生效。参照上游的 `build: build 2.6.x` 做法，在提交 `59792467` 中用 `npm run build` 重新构建。
   - 构建后验证：lint 0 error、flow 0 error、单元测试 1,330 / 1,330、SSR 155 / 155（使用重新构建的产物）。
   - 已提交的旧产物本来就和 `src` 不同步，重新构建同时带入了上游在 2.6.14 构建之后合入 `src` 的修复（例如 `v-on` 的 destroy 钩子）。
   - **weex 产物没有重新构建**：`npm run build` 默认跳过 weex（上游也单独发布 weex），`packages/weex-template-compiler/build.js`、`packages/weex-vue-framework/*.js` 仍是 2.6.14 的产物。如需使用 weex，执行 `npm run build:weex` 后另行提交。
3. **第 2 层根因加固的兼容性**：`compile()` 返回的 AST 是无原型对象（见 CVE-2024-6783 的“兼容性影响”）。如果下游工具依赖 `ast.hasOwnProperty`，需要改用 `Object.prototype.hasOwnProperty.call`。保留第 2 层加固，因为只修第 1 层时 `v-if` / `:key` 等扩展攻击面仍然存在。

后续修复按 [`SPEC.md`](./SPEC.md) 执行，下一个版本为 2.6.16（分支 `v2.6.16`）。

---

## 漏洞详情

### CVE-2024-6783：模板编译器原型污染导致 XSS

#### 来源与地址

| 项目 | 内容 |
| --- | --- |
| CVE 编号 | CVE-2024-6783 |
| GitHub Advisory | GHSA-g3ch-rx76-35fx：<https://github.com/advisories/GHSA-g3ch-rx76-35fx> |
| NVD | <https://nvd.nist.gov/vuln/detail/CVE-2024-6783> |
| 原始披露 | HeroDevs：<https://www.herodevs.com/vulnerability-directory/cve-2024-6783> |
| 其他参考 | OSV <https://osv.dev/GHSA-g3ch-rx76-35fx> · Debian <https://security-tracker.debian.org/tracker/CVE-2024-6783> · GitLab Advisory <https://advisories.gitlab.com/pkg/npm/vue-template-compiler/CVE-2024-6783/> |
| 披露时间 | 2024-07-23 |
| CWE | CWE-79：Improper Neutralization of Input During Web Page Generation（跨站脚本） |
| CVSS | 3.1：**4.2 Moderate**，`CVSS:3.1/AV:N/AC:H/PR:L/UI:N/S:U/C:L/I:L/A:N` |
| 影响范围 | `vue-template-compiler` >= 2.0.0, < 3.0.0。实际影响所有含模板编译器的 Vue 2 构建：`vue.js` 完整版（运行时编译）、`vue-template-compiler`、`vue-server-renderer`（SSR 优化编译器）、weex 编译器 |
| 官方修复 | 无。Vue 2 已于 2023-12-31 停止维护，官方只在 Vue 3 中修复 |
| 漏洞类型 | Vue 源码自身的漏洞，不是第三方依赖漏洞 |
| 是否影响本仓库 | **受影响**：2.6.14 源码中存在，修复前用例实测复现 |
| 风险评估 | 中。前提是攻击者已经能污染 `Object.prototype`（通常借助业务中另一处原型污染漏洞）；满足前提后，任何使用运行时模板编译的页面都会执行攻击者的代码 |

#### 漏洞说明

advisory 的描述：攻击者可以通过修改 `Object.prototype.staticClass` 或 `Object.prototype.staticStyle` 等原型链属性，在 Vue 模板编译阶段执行任意 JavaScript，即“原型污染 → XSS”。

利用前提：攻击者需要先能污染页面中的 `Object.prototype`，常见途径是业务代码或第三方库中的原型污染漏洞，例如不安全的深合并、`qs` / `lodash.merge` 一类的旧版本。
满足前提后，页面里任何一次运行时模板编译（`new Vue({ template })`、`Vue.compile`、SSR 编译）都会执行攻击者的代码。

#### 根因

1. 模板先被解析成 AST。AST 元素由 `src/compiler/parser/index.js` 的 `createASTElement()` 以**普通对象字面量**创建，属性表 `attrsMap` 由 `makeAttrsMap()` 以 `{}` 创建，两者都继承自 `Object.prototype`。
2. codegen 阶段大量以 `if (el.staticClass)`、`el.attrsMap['v-if']` 这类方式读取属性。节点自身没有这个属性时，读到的是 `Object.prototype` 上被污染的值。
3. codegen 把读到的值**不做任何转义，直接拼接**进 render 函数源码（如 `staticClass:${el.staticClass}`），再经 `new Function(code)` 执行，攻击者的代码由此被执行。

受影响的文件 / 函数：

| 文件 | 函数 | 问题点 |
| --- | --- | --- |
| `src/compiler/parser/index.js` | `createASTElement`、`makeAttrsMap`、`rawAttrsMap` | **根因**：AST 元素与属性表继承 `Object.prototype` |
| `src/platforms/web/compiler/modules/class.js`、`style.js` | `genData` | `staticClass` / `classBinding` / `staticStyle` / `styleBinding` 读到原型链 |
| `src/platforms/weex/compiler/modules/class.js`、`style.js` | `genData` | 同上（weex 平台） |
| `src/server/optimizing-compiler/codegen.js` | `elementToOpenTagSegments` | SSR 编译器读取上述 4 个字段 |
| `src/server/optimizing-compiler/optimizer.js` | `optimizeSiblings` | SSR 优化器以对象字面量另外构造 AST 元素 |

#### 研判中发现的扩展攻击面（同一根因）

advisory 只点名了 `staticClass` / `staticStyle`。研判时用 2.6.14 的构建产物实测，确认同一根因下还有以下可利用点，本次一并修复：

| 污染的 key | 进入路径 | 生成代码 |
| --- | --- | --- |
| `classBinding` | `el.classBinding` | `class:(payload)` |
| `styleBinding` | `el.styleBinding` | `style:(payload)` |
| `v-if` | `getAndRemoveAttr → el.attrsMap['v-if'] → el.if` | `return (payload)?_c(...):_e()` |
| `:key` | `getBindingAttr → el.attrsMap[':key'] → el.key` | `{key:(payload)}` |

以上 6 个 key 在修复前都在挂载时**真实执行**了 payload，证据见 [CVE-2024-6783 测试报告](./test-results/CVE-2024-6783-v2.6.15-report.md)。

#### 修复方案（双层防护）

**第 1 层：显式防护（对应 advisory 点名字段）**

在所有把 `staticClass` / `staticStyle` / `classBinding` / `styleBinding` 拼进生成代码的位置，改为只读取 AST 节点的**自身属性**，使用 `shared/util` 中已有的 `hasOwn()`：

- web 编译器：`src/platforms/web/compiler/modules/class.js`、`style.js` 的 `genData`
- weex 编译器：`src/platforms/weex/compiler/modules/class.js`、`style.js` 的 `genData`
- SSR 优化编译器：`src/server/optimizing-compiler/codegen.js` 的 `elementToOpenTagSegments`

**第 2 层：根因加固**

AST 元素及其属性表改为**无原型对象**（`Object.create(null)`），编译器中所有 `el.xxx`、`el.attrsMap[xxx]`、`el.rawAttrsMap[xxx]` 的读取都不会再落到 `Object.prototype` 上，从根上消除这一类注入：

- `createASTElement()`：返回 `extend(Object.create(null), {...})`，`rawAttrsMap` 初值改为 `Object.create(null)`
- `makeAttrsMap()`：`const map = Object.create(null)`
- `outputSourceRange` 下 `rawAttrsMap` 的 `reduce` 初值改为 `Object.create(null)`
- 无原型对象没有 `hasOwnProperty` 方法，`el.attrsMap.hasOwnProperty('v-for')` 改为 `hasOwn(el.attrsMap, 'v-for')`
- SSR 优化器 `optimizeSiblings()` 中以字面量构造的 template 元素同样改为无原型对象

#### 兼容性影响

- 生成的 render 代码**逐字节不变**（已用复杂模板验证），对运行时行为没有影响。
- `compile()` 返回的 `ast` 及其 `attrsMap` / `rawAttrsMap` 变成无原型对象，属性与结构不变。**外部工具如果直接调用 `ast.hasOwnProperty(...)` / `ast.attrsMap.hasOwnProperty(...)` 会报错**，需要改成 `Object.prototype.hasOwnProperty.call(...)`。仓库内只有一处这样调用，已修改；仓库原有测试全部通过。
- 用户自定义的编译器 module（`compilerOptions.modules`）如果以对象字面量自行构造 AST 元素，这类元素只受第 1 层防护覆盖。

#### 残余风险

编译器内部还有其他辅助对象（如 directives、events、attrs 列表中的条目对象），理论上仍可能受原型污染影响。原型污染属于全局性问题，建议业务侧同时：

1. 修复业务代码与依赖中的原型污染源（升级 `lodash`、`qs` 等）；
2. 有条件时在页面入口执行 `Object.freeze(Object.prototype)`；
3. 生产环境尽量使用预编译模板（`vue-loader` / runtime-only 构建），避免运行时编译。

#### 代码修改记录

改动统计：7 个文件，+56 / -27（不含测试）。

| 文件 | 改动 |
| --- | --- |
| `src/compiler/parser/index.js` | `createASTElement`、`makeAttrsMap`、`rawAttrsMap` 改为无原型对象；`hasOwnProperty` 改为 `hasOwn` |
| `src/platforms/web/compiler/modules/class.js` | `genData` 增加 `hasOwn` 判断 |
| `src/platforms/web/compiler/modules/style.js` | `genData` 增加 `hasOwn` 判断 |
| `src/platforms/weex/compiler/modules/class.js` | `genData` 增加 `hasOwn` 判断 |
| `src/platforms/weex/compiler/modules/style.js` | `genData` 增加 `hasOwn` 判断 |
| `src/server/optimizing-compiler/codegen.js` | `elementToOpenTagSegments` 只使用节点自身的 4 个字段 |
| `src/server/optimizing-compiler/optimizer.js` | `optimizeSiblings` 中构造的元素改为无原型对象 |

完整 diff（与 [`patches/CVE-2024-6783-v2.6.15.patch`](./patches/CVE-2024-6783-v2.6.15.patch) 一致）：

```diff
diff --git a/src/compiler/parser/index.js b/src/compiler/parser/index.js
index c4753e12..23cfcefd 100644
--- a/src/compiler/parser/index.js
+++ b/src/compiler/parser/index.js
@@ -5,7 +5,7 @@ import { parseHTML } from './html-parser'
 import { parseText } from './text-parser'
 import { parseFilters } from './filter-parser'
 import { genAssignmentCode } from '../directives/model'
-import { extend, cached, no, camelize, hyphenate } from 'shared/util'
+import { extend, cached, no, camelize, hyphenate, hasOwn } from 'shared/util'
 import { isIE, isEdge, isServerRendering } from 'core/util/env'
 
 import {
@@ -62,15 +62,19 @@ export function createASTElement (
   attrs: Array<ASTAttr>,
   parent: ASTElement | void
 ): ASTElement {
-  return {
+  // CVE-2024-6783: create AST elements (and their attribute maps) without a
+  // prototype, so that lookups such as `el.if` or `el.attrsMap['v-if']` can
+  // never fall back to values injected into a polluted Object.prototype and
+  // end up in the generated render function source.
+  return extend(Object.create(null), {
     type: 1,
     tag,
     attrsList: attrs,
     attrsMap: makeAttrsMap(attrs),
-    rawAttrsMap: {},
+    rawAttrsMap: Object.create(null),
     parent,
     children: []
-  }
+  })
 }
 
 /**
@@ -196,7 +200,7 @@ export function parse (
         { start: el.start }
       )
     }
-    if (el.attrsMap.hasOwnProperty('v-for')) {
+    if (hasOwn(el.attrsMap, 'v-for')) {
       warnOnce(
         'Cannot use v-for on stateful component root element because ' +
         'it renders multiple elements.',
@@ -234,10 +238,10 @@ export function parse (
         if (options.outputSourceRange) {
           element.start = start
           element.end = end
-          element.rawAttrsMap = element.attrsList.reduce((cumulated, attr) => {
+          element.rawAttrsMap = element.attrsList.reduce((cumulated: { [key: string]: ASTAttr }, attr) => {
             cumulated[attr.name] = attr
             return cumulated
-          }, {})
+          }, (Object.create(null): any))
         }
         attrs.forEach(attr => {
           if (invalidAttributeRE.test(attr.name)) {
@@ -917,7 +921,8 @@ function parseModifiers (name: string): Object | void {
 }
 
 function makeAttrsMap (attrs: Array<Object>): Object {
-  const map = {}
+  // CVE-2024-6783: no prototype, see createASTElement
+  const map = Object.create(null)
   for (let i = 0, l = attrs.length; i < l; i++) {
     if (
       process.env.NODE_ENV !== 'production' &&
diff --git a/src/platforms/web/compiler/modules/class.js b/src/platforms/web/compiler/modules/class.js
index 378c959c..c21734ae 100644
--- a/src/platforms/web/compiler/modules/class.js
+++ b/src/platforms/web/compiler/modules/class.js
@@ -6,6 +6,7 @@ import {
   getBindingAttr,
   baseWarn
 } from 'compiler/helpers'
+import { hasOwn } from 'shared/util'
 
 function transformNode (el: ASTElement, options: CompilerOptions) {
   const warn = options.warn || baseWarn
@@ -33,10 +34,13 @@ function transformNode (el: ASTElement, options: CompilerOptions) {
 
 function genData (el: ASTElement): string {
   let data = ''
-  if (el.staticClass) {
+  // CVE-2024-6783: only read own properties of the AST node, never values
+  // inherited from a (possibly polluted) Object.prototype, because they are
+  // concatenated into the generated render function source as-is.
+  if (hasOwn(el, 'staticClass') && el.staticClass) {
     data += `staticClass:${el.staticClass},`
   }
-  if (el.classBinding) {
+  if (hasOwn(el, 'classBinding') && el.classBinding) {
     data += `class:${el.classBinding},`
   }
   return data
diff --git a/src/platforms/web/compiler/modules/style.js b/src/platforms/web/compiler/modules/style.js
index 8c6bb988..871df21e 100644
--- a/src/platforms/web/compiler/modules/style.js
+++ b/src/platforms/web/compiler/modules/style.js
@@ -7,6 +7,7 @@ import {
   getBindingAttr,
   baseWarn
 } from 'compiler/helpers'
+import { hasOwn } from 'shared/util'
 
 function transformNode (el: ASTElement, options: CompilerOptions) {
   const warn = options.warn || baseWarn
@@ -36,10 +37,13 @@ function transformNode (el: ASTElement, options: CompilerOptions) {
 
 function genData (el: ASTElement): string {
   let data = ''
-  if (el.staticStyle) {
+  // CVE-2024-6783: only read own properties of the AST node, never values
+  // inherited from a (possibly polluted) Object.prototype, because they are
+  // concatenated into the generated render function source as-is.
+  if (hasOwn(el, 'staticStyle') && el.staticStyle) {
     data += `staticStyle:${el.staticStyle},`
   }
-  if (el.styleBinding) {
+  if (hasOwn(el, 'styleBinding') && el.styleBinding) {
     data += `style:(${el.styleBinding}),`
   }
   return data
diff --git a/src/platforms/weex/compiler/modules/class.js b/src/platforms/weex/compiler/modules/class.js
index 05a0182f..cb3003c6 100644
--- a/src/platforms/weex/compiler/modules/class.js
+++ b/src/platforms/weex/compiler/modules/class.js
@@ -6,6 +6,7 @@ import {
   getBindingAttr,
   baseWarn
 } from 'compiler/helpers'
+import { hasOwn } from 'shared/util'
 
 type StaticClassResult = {
   dynamic: boolean,
@@ -37,10 +38,13 @@ function transformNode (el: ASTElement, options: CompilerOptions) {
 
 function genData (el: ASTElement): string {
   let data = ''
-  if (el.staticClass) {
+  // CVE-2024-6783: only read own properties of the AST node, never values
+  // inherited from a (possibly polluted) Object.prototype, because they are
+  // concatenated into the generated render function source as-is.
+  if (hasOwn(el, 'staticClass') && el.staticClass) {
     data += `staticClass:${el.staticClass},`
   }
-  if (el.classBinding) {
+  if (hasOwn(el, 'classBinding') && el.classBinding) {
     data += `class:${el.classBinding},`
   }
   return data
diff --git a/src/platforms/weex/compiler/modules/style.js b/src/platforms/weex/compiler/modules/style.js
index 9b0cd446..85659441 100644
--- a/src/platforms/weex/compiler/modules/style.js
+++ b/src/platforms/weex/compiler/modules/style.js
@@ -1,6 +1,6 @@
 /* @flow */
 
-import { cached, camelize, isPlainObject } from 'shared/util'
+import { cached, camelize, isPlainObject, hasOwn } from 'shared/util'
 import { parseText } from 'compiler/parser/text-parser'
 import {
   getAndRemoveAttr,
@@ -42,10 +42,13 @@ function transformNode (el: ASTElement, options: CompilerOptions) {
 
 function genData (el: ASTElement): string {
   let data = ''
-  if (el.staticStyle) {
+  // CVE-2024-6783: only read own properties of the AST node, never values
+  // inherited from a (possibly polluted) Object.prototype, because they are
+  // concatenated into the generated render function source as-is.
+  if (hasOwn(el, 'staticStyle') && el.staticStyle) {
     data += `staticStyle:${el.staticStyle},`
   }
-  if (el.styleBinding) {
+  if (hasOwn(el, 'styleBinding') && el.styleBinding) {
     data += `style:${el.styleBinding},`
   }
   return data
diff --git a/src/server/optimizing-compiler/codegen.js b/src/server/optimizing-compiler/codegen.js
index 93997613..e579e5ea 100644
--- a/src/server/optimizing-compiler/codegen.js
+++ b/src/server/optimizing-compiler/codegen.js
@@ -23,6 +23,7 @@ import {
 } from './modules'
 
 import { escape } from 'web/server/util'
+import { hasOwn } from 'shared/util'
 import { optimizability } from './optimizer'
 import type { CodegenResult } from 'compiler/codegen/index'
 
@@ -170,21 +171,28 @@ function elementToOpenTagSegments (el, state): Array<StringSegment> {
   if ((binding = el.attrsMap['v-bind.prop'])) {
     segments.push({ type: EXPRESSION, value: `_ssrDOMProps(${binding})` })
   }
+  // CVE-2024-6783: only use own properties of the AST node, never values
+  // inherited from a (possibly polluted) Object.prototype, because they are
+  // concatenated into the generated render function source as-is.
+  const staticClass = hasOwn(el, 'staticClass') ? el.staticClass : undefined
+  const classBinding = hasOwn(el, 'classBinding') ? el.classBinding : undefined
+  const staticStyle = hasOwn(el, 'staticStyle') ? el.staticStyle : undefined
+  const styleBinding = hasOwn(el, 'styleBinding') ? el.styleBinding : undefined
   // class
-  if (el.staticClass || el.classBinding) {
+  if (staticClass || classBinding) {
     segments.push.apply(
       segments,
-      genClassSegments(el.staticClass, el.classBinding)
+      genClassSegments(staticClass, classBinding)
     )
   }
   // style & v-show
-  if (el.staticStyle || el.styleBinding || el.attrsMap['v-show']) {
+  if (staticStyle || styleBinding || el.attrsMap['v-show']) {
     segments.push.apply(
       segments,
       genStyleSegments(
         el.attrsMap.style,
-        el.staticStyle,
-        el.styleBinding,
+        staticStyle,
+        styleBinding,
         el.attrsMap['v-show']
       )
     )
diff --git a/src/server/optimizing-compiler/optimizer.js b/src/server/optimizing-compiler/optimizer.js
index d89cbd0a..645158f4 100644
--- a/src/server/optimizing-compiler/optimizer.js
+++ b/src/server/optimizing-compiler/optimizer.js
@@ -10,7 +10,7 @@
  * components/slots/custom directives.
  */
 
-import { no, makeMap, isBuiltInTag } from 'shared/util'
+import { no, makeMap, isBuiltInTag, extend } from 'shared/util'
 
 // optimizability constants
 export const optimizability = {
@@ -78,16 +78,17 @@ function optimizeSiblings (el) {
   let currentOptimizableGroup = []
   const pushGroup = () => {
     if (currentOptimizableGroup.length) {
-      optimizedChildren.push({
+      // CVE-2024-6783: prototype-less AST element, see createASTElement
+      optimizedChildren.push(extend(Object.create(null), {
         type: 1,
         parent: el,
         tag: 'template',
         attrsList: [],
-        attrsMap: {},
-        rawAttrsMap: {},
+        attrsMap: Object.create(null),
+        rawAttrsMap: Object.create(null),
         children: currentOptimizableGroup,
         ssrOptimizability: optimizability.FULL
-      })
+      }))
     }
     currentOptimizableGroup = []
   }
```

#### 测试用例

文件：`test/unit/security/cve-2024-6783.spec.js`，共 25 个用例。

| 类型 | 数量 | 内容 |
| --- | --- | --- |
| 漏洞触发用例 | 24 | 6 个 key（`staticClass`、`staticStyle`、`classBinding`、`styleBinding`、`v-if`、`:key`）× 4 条路径（web 编译器、SSR 编译器、weex 编译器、`new Vue({template}).$mount()` 真实执行） |
| 回归用例 | 1 | 节点自身的 class / style 仍正常生成（web 与 SSR） |

设计要点：
- 模板元素必须带属性，否则 plain 元素会跳过 `genData`，走不到漏洞代码；
- 同时检查 `render` 与 `staticRenderFns`；
- 每个用例使用不同模板，避免 Vue 运行时编译缓存掩盖结果；
- payload 写入 `Object` 上的标记，而不是 `window`，因为 render 函数在 `with(this)` 中执行，开发模式下只有白名单全局变量能穿透 vm 代理。

| 结果 | 修复前 | 修复后 |
| --- | --- | --- |
| 漏洞触发用例 | 24 ✖（全部命中，6 个挂载用例中 payload 均被执行） | 24 ✔ |
| 回归用例 | 1 ✔ | 1 ✔ |

### CVE-2024-9506：parseHTML 低效正则导致 ReDoS

#### 来源与地址

| 项目 | 内容 |
| --- | --- |
| CVE 编号 | CVE-2024-9506 |
| GitHub Advisory | GHSA-5j4c-8p2g-v4jx：<https://github.com/advisories/GHSA-5j4c-8p2g-v4jx> |
| NVD | <https://nvd.nist.gov/vuln/detail/CVE-2024-9506> |
| 原始披露 | HeroDevs：<https://www.herodevs.com/vulnerability-directory/cve-2024-9506> |
| 其他参考 | Red Hat <https://access.redhat.com/security/cve/cve-2024-9506> · Bugzilla <https://bugzilla.redhat.com/show_bug.cgi?id=2318799> · Snyk <https://security.snyk.io/vuln/SNYK-JS-VUE-8219889> · OSV <https://osv.dev/GHSA-5j4c-8p2g-v4jx> |
| 披露时间 | 2024-10-15 |
| CWE | CWE-1333：Inefficient Regular Expression Complexity（低效正则表达式复杂度） |
| CVSS | 4.0：**2.9 Low**，`CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:N/VI:N/VA:L/SC:N/SI:N/SA:N/E:P`（NVD 3.1 为 3.7 Low） |
| 影响范围 | `vue` >= 2.0.0-alpha.1, < 3.0.0-alpha.0，以及 `vue-template-compiler` 全部 2.x 版本 |
| 官方修复 | 2.x 无；只在 3.0.0-alpha.0 及以上修复 |
| 漏洞类型 | Vue 源码自身的漏洞，不是第三方依赖漏洞 |
| 是否影响本仓库 | **受影响**：2.6.14 源码中存在，修复前用例实测复现 |
| 风险评估 | 低~中。攻击者需要能控制交给运行时编译器的模板字符串（例如模板来自用户输入或接口）；100KB 量级的输入就能阻塞浏览器主线程数秒至数十秒，SSR 场景下会阻塞 Node 进程 |

#### 漏洞说明

advisory 的描述：`parseHTML()` 中用于检查结束标签的正则效率低下，攻击者构造特殊输入即可造成正则表达式拒绝服务（ReDoS），导致应用变慢。
官方 PoC 是一个模板，结构为：一个 `<script>` 标签，后面跟极长的一串 `<` 字符，最后以不匹配的 `</textarea>` 结尾。

利用前提：攻击者能控制交给运行时编译器的模板字符串，例如模板来自用户输入、CMS 配置或接口返回的内容。浏览器端会冻结页面主线程，SSR 场景下会阻塞整个 Node 进程。

#### 根因

`src/compiler/parser/html-parser.js` 的 `parseHTML()` 处理纯文本标签（`script` / `style` / `textarea`）的内容时，用下面的正则查找结束标签：

```js
const reStackedTag = reCache[stackedTag] || (reCache[stackedTag] =
  new RegExp('([\\s\\S]*?)(</' + stackedTag + '[^>]*>)', 'i'))
const rest = html.replace(reStackedTag, ...)
```

1. 正则**没有锚定开头**（`^`）。找不到结束标签时，正则引擎会从第 0、1、2……每一个位置重新尝试，每次 `[\s\S]*?` 都要懒惰扫描到文本末尾，复杂度 **O(n²)**。
2. 如果内容里有大量 `</textarea` 但没有 `>`，在每个起点、每个 `</textarea` 位置，`[^>]*` 还要再扫描到末尾，复杂度上升到 **O(n³)**。

受影响的文件 / 函数：`src/compiler/parser/html-parser.js` 的 `parseHTML()`（纯文本标签分支）。

实测（修复前，多次运行）：100,000 个 `<` 需要 4.4 ~ 42.8 秒；5,000 字符的 `</textarea` 重复串需要 1.5 ~ 5.5 秒；60,000 字符时超过 300 秒仍未结束。

#### 修复方案

用线性扫描函数 `findPlainTextEndTag(html, tag)` 替换正则，查找逻辑与原正则**完全等价**：

1. 用 `indexOf('</')` 依次找到每个候选位置，对紧跟的 `tag.length` 个字符做大小写不敏感比较，找到第一个 `</tag`，对应原正则的懒惰匹配加 `i` 标志；
2. 从该位置之后用 `indexOf('>')` 找第一个 `>`，对应原正则的 `[^>]*>`；
3. 任一步找不到就返回 `null`，调用方保持原有的“未匹配”兜底逻辑（`rest === html`、`endTagLength = 0`）；
4. 文本后处理（注释 / CDATA 解包、textarea 首个换行忽略、`options.chars` 回调）保持不变；
5. 删除不再使用的 `reCache`。

**等价性论证**：原正则的捕获组 `([\s\S]*?)` 在位置 0 就能匹配任意长度的前缀，所以只要存在匹配，匹配一定从位置 0 开始，结束标签是第一个“之后还有 `>` 的 `</tag`”。
而如果第一个 `</tag` 之后没有 `>`，更靠后的 `</tag` 之后也不可能有 `>`。所以“第一个 `</tag` + 其后第一个 `>`”与原正则结果一致。
另外用 **200,001 组**随机输入做了模糊对比（含大小写混合、`İ`、开尔文符号 `K` 等特殊 Unicode 字符），结果全部一致。

改造后时间复杂度为 **O(n)**，同样的恶意输入解析时间降到 10ms 以内。

#### 兼容性影响

没有对外行为变化：结束标签的识别规则、文本内容、回调参数与位置信息（`start` / `end`）都与原实现一致，已由 4 个行为等价回归用例和全部原有 parser 用例验证。

#### 代码修改记录

改动统计：1 个文件，+34 / -6（不含测试）。

| 文件 | 改动 |
| --- | --- |
| `src/compiler/parser/html-parser.js` | 新增 `findPlainTextEndTag()`；纯文本标签分支改用它查找结束标签；删除 `reCache` |

完整 diff（与 [`patches/CVE-2024-9506-v2.6.15.patch`](./patches/CVE-2024-9506-v2.6.15.patch) 一致）：

```diff
diff --git a/src/compiler/parser/html-parser.js b/src/compiler/parser/html-parser.js
index 37c1fa24..655b7490 100644
--- a/src/compiler/parser/html-parser.js
+++ b/src/compiler/parser/html-parser.js
@@ -28,7 +28,6 @@ const conditionalComment = /^<!\[/
 
 // Special Elements (can contain anything)
 export const isPlainTextElement = makeMap('script,style,textarea', true)
-const reCache = {}
 
 const decodingMap = {
   '&lt;': '<',
@@ -46,6 +45,30 @@ const encodedAttrWithNewLines = /&(?:lt|gt|quot|amp|#39|#10|#9);/g
 const isIgnoreNewlineTag = makeMap('pre,textarea', true)
 const shouldIgnoreFirstNewline = (tag, html) => tag && isIgnoreNewlineTag(tag) && html[0] === '\n'
 
+/**
+ * CVE-2024-9506: find the end tag of a plain-text element (script, style,
+ * textarea) in linear time.
+ *
+ * Equivalent to matching /([\s\S]*?)(<\/tag[^>]*>)/i against `html`: the end
+ * tag is the first case-insensitive occurrence of "</tag", up to and including
+ * the first ">" after it. If that occurrence has no ">" after it, no later one
+ * can have one either, so there is no match.
+ *
+ * Returns the [start, end) index range of the end tag, or null if not found.
+ */
+function findPlainTextEndTag (html, tag) {
+  const tagLength = tag.length
+  let start = html.indexOf('</')
+  while (start !== -1) {
+    if (html.slice(start + 2, start + 2 + tagLength).toLowerCase() === tag) {
+      const end = html.indexOf('>', start + 2 + tagLength)
+      return end === -1 ? null : [start, end + 1]
+    }
+    start = html.indexOf('</', start + 2)
+  }
+  return null
+}
+
 function decodeAttr (value, shouldDecodeNewlines) {
   const re = shouldDecodeNewlines ? encodedAttrWithNewLines : encodedAttr
   return value.replace(re, match => decodingMap[match])
@@ -146,9 +169,14 @@ export function parseHTML (html, options) {
     } else {
       let endTagLength = 0
       const stackedTag = lastTag.toLowerCase()
-      const reStackedTag = reCache[stackedTag] || (reCache[stackedTag] = new RegExp('([\\s\\S]*?)(</' + stackedTag + '[^>]*>)', 'i'))
-      const rest = html.replace(reStackedTag, function (all, text, endTag) {
-        endTagLength = endTag.length
+      // CVE-2024-9506: locate the end tag with a linear scan instead of the
+      // unanchored regex /([\s\S]*?)(<\/tag[^>]*>)/i, which takes O(n^2) or
+      // O(n^3) time on crafted unclosed input (ReDoS).
+      const endTagRange = findPlainTextEndTag(html, stackedTag)
+      let rest = html
+      if (endTagRange) {
+        let text = html.slice(0, endTagRange[0])
+        endTagLength = endTagRange[1] - endTagRange[0]
         if (!isPlainTextElement(stackedTag) && stackedTag !== 'noscript') {
           text = text
             .replace(/<!\--([\s\S]*?)-->/g, '$1') // #7298
@@ -160,8 +188,8 @@ export function parseHTML (html, options) {
         if (options.chars) {
           options.chars(text)
         }
-        return ''
-      })
+        rest = html.slice(endTagRange[1])
+      }
       index += html.length - rest.length
       html = rest
       parseEndTag(stackedTag, index - endTagLength, index)
```

#### 测试用例

文件：`test/unit/security/cve-2024-9506.spec.js`，共 9 个用例。

| 类型 | 数量 | 内容 |
| --- | --- | --- |
| 漏洞触发用例 | 5 | 官方 PoC 形态 × `script` / `style` / `textarea`（100,000 个 `<`）；500 个不带 `>` 的 `</textarea`（O(n³) 形态）；完整 `compile()` 路径。断言耗时 < 500ms |
| 行为等价回归用例 | 4 | 结束标签大小写不敏感、可带空白；内容可含 `<`，取第一个结束标签；textarea 忽略首个换行；未闭合标签保持原兜底行为 |

| 结果 | 修复前 | 修复后 |
| --- | --- | --- |
| 漏洞触发用例 | 5 ✖（6,195 / 5,721 / 5,629 / 1,838 / 5,420 ms） | 5 ✔（全部 < 500ms，整套 34 个用例共 0.13 秒） |
| 回归用例 | 4 ✔ | 4 ✔ |
