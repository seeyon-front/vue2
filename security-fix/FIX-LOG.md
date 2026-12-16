# 安全漏洞修复日志

本仓库 `seeyon-front/vue2` fork 自 [vuejs/vue](https://github.com/vuejs/vue) 的 **v2.6.14**（提交 `65a333fc`），只用于修复 Vue 2.6 的安全漏洞，不增加新功能。修复流程见 [`SPEC.md`](./SPEC.md)。

| 项目 | 内容 |
| --- | --- |
| 当前版本 | `vue@2.6.16`（分支 `v2.6.16`） |
| 已修复漏洞 | 2 个：CVE-2024-6783、CVE-2024-9506（2.6.15 首次修复，2.6.16 补全） |
| 测试报告 | 每个 CVE 每个版本一份 `test-results/{CVE}-v2.6.X-report.md`；各版本全量单元测试 `test-results/vue-2.6.X-unit-test-report.md`、修改点报告 `test-results/vue-2.6.X-changed-code-test-report.md`（2.6.16 起） |
| 补丁 / 演示 | `patches/{CVE}-v2.6.X.patch`；浏览器演示 [`demo/`](./demo/README.md) |

## 修复时间线

最新的在最上面。每个版本只记录该版本最终代码相对上一版本修复的 CVE。

| 修复日期 | 版本（分支） | CVE | 漏洞 | 严重性 | 修复提交 | 测试报告 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | 2.6.16（`v2.6.16`） | [CVE-2024-9506](#cve-2024-9506parsehtml-低效正则导致-redos) | 模板编译器另外 4 个低效正则导致 ReDoS（补全） | 低（CVSS 4.0：2.9） | `ca2433b7` | [报告](./test-results/CVE-2024-9506-v2.6.16-report.md) |
| 2026-12-16 | 2.6.16（`v2.6.16`） | [CVE-2024-6783](#cve-2024-6783模板编译器原型污染导致-xss) | 模板编译器原型污染导致 XSS（补全：可枚举污染绕过、编译选项与默认值） | 中（CVSS 3.1：4.2） | `88973844` | [报告](./test-results/CVE-2024-6783-v2.6.16-report.md) |
| 2026-12-09 | 2.6.15（`v2.6.15`） | [CVE-2024-9506](#cve-2024-9506parsehtml-低效正则导致-redos) | parseHTML 低效正则导致 ReDoS | 低（CVSS 4.0：2.9） | `511e4737` | [报告](./test-results/CVE-2024-9506-v2.6.15-report.md) |
| 2026-12-09 | 2.6.15（`v2.6.15`） | [CVE-2024-6783](#cve-2024-6783模板编译器原型污染导致-xss) | 模板编译器原型污染导致 XSS | 中（CVSS 3.1：4.2） | `6b5f0c25` | [报告](./test-results/CVE-2024-6783-v2.6.15-report.md) |

---

## 版本发布记录

### 2.6.16（分支 `v2.6.16`）

补全 2.6.15 对 CVE-2024-6783、CVE-2024-9506 的修复。版本号 2.6.15 → 2.6.16，`package.json`、`packages/vue-template-compiler/package.json`、`packages/vue-server-renderer/package.json` 三处同步。本节与各 CVE 的“2.6.16 修复”只记录 2.6.16 最终代码相对 2.6.15（分支 `v2.6.15`，提交 `ccd0db4d`）的变化。

起因：

1. **CVE-2024-6783 的修复可被绕过**：2.6.15 用 `extend(Object.create(null), {...})` 创建 AST 元素，`extend` 的 `for-in` 会把**可枚举**的原型污染（普通赋值 `Object.prototype.staticClass = ...`，也是不安全深合并写入 `__proto__` 的结果）拷贝成元素的自身属性，`hasOwn` 检查随之失效，payload 仍被拼进 render 代码并在挂载时执行。
2. **对照官方 Vue 3 的修复，两个 CVE 都还有同一根因下的攻击面没有覆盖**：CVE-2024-6783 的编译选项（`delimiters`、SSR `scopeId` 等）、事件与 `v-model` 的默认修饰符、文本节点等其他编译器对象与查表对象；CVE-2024-9506 的 4 个同类超线性正则（`v-for` 别名、插值、事件处理函数、修饰符）。

#### 结论速览

| CVE | 严重性 | 2.6.15 | 2.6.16 | 改动文件 |
| --- | --- | --- | --- | --- |
| CVE-2024-6783 | 中（CVSS 3.1：4.2） | 272 个安全用例中 **211 个失败**：可枚举污染绕过 AST 防护；编译选项（`delimiters`、SSR `scopeId` 等）、事件与 `v-model` 的默认修饰符被污染后改变生成代码或注入代码；构建产物上编译器读取的 137 个键全部有影响（可枚举污染下全部，不可枚举污染下 29 个），其中 4 个注入代码 | 272 / 272 通过；137 个键两种污染下生成代码与未污染时完全相同 | 14 个 |
| CVE-2024-9506 | 低（CVSS 4.0：2.9） | 40 个安全用例中 **7 个失败**：`parseHTML` 已在 2.6.15 修复；`v-for`、插值（含自定义分隔符）、事件处理函数、修饰符（含 `.prop` 简写）4 个同类正则单次解析约 2.5 ~ 5.2 秒 | 40 / 40 通过，解析在几十毫秒以内 | 3 个 |
| 回归 | – | 同一套 1,700 个单元测试中只有上述 218 个安全用例失败 | 单元测试 1,700 / SSR 155 / Weex 115 **全部通过**，lint、flow、build 通过；相对 2.6.15 的改动行覆盖率语句、分支、函数、行均为 100%；模板编译耗时与 2.6.15 基本相同（约 +1%）（见 CVE 报告的“回归测试”） | – |

#### 提交记录

分支 `v2.6.16`，基于 `main` 的 `48530bec`（包含 `v2.6.15` 的全部提交）：

| 提交 | 提交信息 | 内容 |
| --- | --- | --- |
| `451044e6` | `test(security): add changed-code coverage and result archive tools` | 修改点覆盖率 `npm run test:changed:cover`、结果归档 `npm run test:archive`、`karma.local.config.js` 的输出目录；`karma.base.config.js` 中 `NODE_ENV`、`VBIND_PROP_SHORTHAND` 改为运行时读取 |
| `40eeb484` | `docs(security): add version to per-CVE file names` | 同一 CVE 可能在多个版本中修复，2.6.15 的补丁、报告、演示文件改为 `{CVE}-v2.6.15` 命名（内容不变）；SPEC 的版本、命名与记录规则 |
| `88973844` | `fix(CVE-2024-6783): block prototype pollution through compiler options and defaults` | 本 CVE 的源码修复（`events.js`、`parser/index.js` 为只含本 CVE 修改的状态）+ 用例 + 补丁 + 演示 + 测试报告 |
| `ca2433b7` | `fix(CVE-2024-9506): replace super-linear regexes in the template compiler` | 3 个源码文件 + 用例 + 补丁 + 演示 + 测试报告 |
| `753a8f77` | `test: add coverage supplement tests` | `test/unit/coverage-supplement/` |
| 本提交 | `build: build 2.6.16` | 三处版本号 2.6.15 → 2.6.16、重新构建的产物、`vue-2.6.16.js`、2.6.16 全量单测报告与修改点报告、演示说明、本日志 |

提交先进入 `v2.6.16`，再快进合并到 `main`，推送 `main` 与 `v2.6.16`；按团队约定**不打标签**。分支 `v2.6.15` 保持不变。

#### 验证结果

| 项目 | 报告 | 结果（2.6.15 → 2.6.16） |
| --- | --- | --- |
| CVE-2024-6783（步骤 3、5） | [`test-results/CVE-2024-6783-v2.6.16-report.md`](./test-results/CVE-2024-6783-v2.6.16-report.md) | 安全用例 211 ✖ → 272 ✔；构建产物上 137 个键的污染扫描由“全部有影响、4 个注入”变为全部无影响；正常模板编译输出逐字节一致 |
| CVE-2024-9506（步骤 3、5） | [`test-results/CVE-2024-9506-v2.6.16-report.md`](./test-results/CVE-2024-9506-v2.6.16-report.md) | 安全用例 7 ✖ → 40 ✔；恶意输入解析由数秒降到毫秒级；差分测试全部一致 |
| 修改点覆盖率（步骤 5） | [`test-results/vue-2.6.16-changed-code-test-report.md`](./test-results/vue-2.6.16-changed-code-test-report.md) | 相对 `v2.6.15` 的改动行：语句 153 / 153、分支 104 / 104、函数 8 / 8、行 148 / 148，均为 100% |
| 全量单元测试与覆盖率（步骤 6） | [`test-results/vue-2.6.16-unit-test-report.md`](./test-results/vue-2.6.16-unit-test-report.md) | 1,700 / 1,700 通过；用例扩充前（1,608 个）语句 99.07%、分支 94.2%、函数 98.3%、行 99.17%，扩充后 99.92%、98.61%、100%、99.92%；120 个源码文件按文件达标 74 → 120 |
| 回归（步骤 6） | 两份 CVE 报告的“回归测试”一节 | SSR 155 / Weex 115 通过；lint、flow、build 通过；正常模板编译输出逐字节一致，编译耗时与 2.6.15 基本相同（约 +1%） |

复现命令：

```powershell
# 安全用例
$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js
# 全量单元测试 + 覆盖率，结果在 test-results/unit/、test-results/coverage/
npm run test:all:cover
# 修改点覆盖率（相对 2.6.15），结果在 test-results/coverage/changed/
npm run test:changed:cover -- --base v2.6.15
```

新增或修改的测试相关文件：

| 文件 | 说明 |
| --- | --- |
| `test/unit/security/cve-2024-6783.spec.js` | CVE-2024-6783 用例，25 → 272 个 |
| `test/unit/security/cve-2024-9506.spec.js` | CVE-2024-9506 用例，9 → 40 个 |
| `test/unit/security/changed-coverage.js` | 修改点覆盖率，`npm run test:changed:cover -- --base <基线>` |
| `test/unit/security/archive-results.js` | 把 `test-results/unit/`、`coverage/` 按版本复制保留，`npm run test:archive -- <名称>` |
| `test/unit/coverage-supplement/` | 为全量按文件覆盖率补充的用例（92 个） |
| `test/unit/karma.base.config.js` | `process.env.NODE_ENV` 改为运行时读取 `window.__VUE_TEST_NODE_ENV__`（未设置时仍为开发模式），供补充用例测试生产模式分支；`VBIND_PROP_SHORTHAND` 改为运行时读取 `window.__VUE_TEST_VBIND_PROP_SHORTHAND__`（未设置时仍为关闭），供安全用例测试 `.prop` 简写 |
| `test/unit/karma.local.config.js` | 结果目录改为 `test-results/unit/`、`test-results/coverage/`，可用环境变量指定 |

##### 浏览器演示用例

同一 CVE 的每个版本一组页面，`{CVE}-v2.6.16-vulnerable.html` 加载上一版本 `vue-2.6.15.js`，`{CVE}-v2.6.16-fixed.html` 加载 `vue-2.6.16.js`，两个文件只有 Vue 的 `<script src>` 一行不同，见 [`demo/README.md`](./demo/README.md)。

| 页面 | Vue 文件 | 实测结果（Chrome） |
| --- | --- | --- |
| `demo/CVE-2024-6783-v2.6.16-vulnerable.html` | `vue-2.6.15.js` | 38 个漏洞触发用例中 **19 个命中**（可枚举污染的 AST 字段、`delimiters` 编译与挂载、事件与指令默认值），挂载用例中注入代码被执行，弹出 alert；另 19 个为 2.6.15 已修复的用例，显示安全；3 个回归用例通过 |
| `demo/CVE-2024-6783-v2.6.16-fixed.html` | `vue-2.6.16.js` | 38 个漏洞触发用例全部 **安全**，3 个回归用例通过，不弹 alert |
| `demo/CVE-2024-9506-v2.6.16-vulnerable.html` | `vue-2.6.15.js` | 9 个漏洞触发用例中 **4 个命中**（`v-for`、插值、事件处理函数、修饰符，每个 2.7 ~ 4.4 秒），页面卡住，弹出 alert；parseHTML 的 5 个在 2.6.15 已修复，显示安全；5 个回归用例通过 |
| `demo/CVE-2024-9506-v2.6.16-fixed.html` | `vue-2.6.16.js` | 9 个漏洞触发用例全部 **安全**（解析 21 ms 以内），5 个回归用例通过，不弹 alert |

浏览器版 `vue.js` 只包含 web 编译器，SSR 和 weex 编译器的用例只在 karma 测试中运行。

#### 决定事项

1. **升版本而不是改写 2.6.15**：2.6.15 已经发布，下游可能已按分支 `v2.6.15` 安装。补全的修复发布为 2.6.16，分支 `v2.6.15` 保持不变；SPEC 改为“已发布的版本不再改动”。
2. **文件按“CVE + 版本”命名**：同一 CVE 在多个版本中修复，补丁、报告、演示改为 `{CVE}-v2.6.X` 命名，每个版本一套，各自只记录相对上一版本的变化；2.6.15 的文件只改名与文件内链接，内容不变。
3. **构建产物一并提交**：与 2.6.15 相同，用 `npm run build` 重新构建 `dist/*.js`、`packages/vue-template-compiler/*.js`、`packages/vue-server-renderer/*.js`；weex 产物仍未重新构建（见 2.6.15 决定事项 2）。
4. **修复范围以编译器为界**：对照 Vue 3 后，编译器读取的 AST 字段、编译选项、默认值与查表对象都已防护；运行时的 `$options.template` 与 SSR 运行时的 `_scopeId` 在 Vue 3 中同样没有防护，不在本次范围内，记为 CVE-2024-6783 的残余风险。
5. **编译耗时**：整体与 2.6.15 基本相同（编译器构建产物交替 20 轮中位数约 +1%）；带事件处理的小模板约慢 20%（事件处理对象与修饰符改为无原型对象），单次编译仍在 0.03 ms 以内。只影响运行时编译，接受。

测试、覆盖率与结果目录的通用要求见 [`SPEC.md`](./SPEC.md)。后续修复按 SPEC 执行，下一个版本为 2.6.17（分支 `v2.6.17`）。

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

#### 2.6.15 修复

本小节记录 2.6.15 相对 2.6.14 的修复（2.6.15 发布时的内容，只更新了文件链接）。

##### 研判中发现的扩展攻击面（同一根因）

advisory 只点名了 `staticClass` / `staticStyle`。研判时用 2.6.14 的构建产物实测，确认同一根因下还有以下可利用点，本次一并修复：

| 污染的 key | 进入路径 | 生成代码 |
| --- | --- | --- |
| `classBinding` | `el.classBinding` | `class:(payload)` |
| `styleBinding` | `el.styleBinding` | `style:(payload)` |
| `v-if` | `getAndRemoveAttr → el.attrsMap['v-if'] → el.if` | `return (payload)?_c(...):_e()` |
| `:key` | `getBindingAttr → el.attrsMap[':key'] → el.key` | `{key:(payload)}` |

以上 6 个 key 在修复前都在挂载时**真实执行**了 payload，证据见 [CVE-2024-6783 测试报告](./test-results/CVE-2024-6783-v2.6.15-report.md)。

##### 修复方案（双层防护）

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

##### 兼容性影响

- 生成的 render 代码**逐字节不变**（已用复杂模板验证），对运行时行为没有影响。
- `compile()` 返回的 `ast` 及其 `attrsMap` / `rawAttrsMap` 变成无原型对象，属性与结构不变。**外部工具如果直接调用 `ast.hasOwnProperty(...)` / `ast.attrsMap.hasOwnProperty(...)` 会报错**，需要改成 `Object.prototype.hasOwnProperty.call(...)`。仓库内只有一处这样调用，已修改；仓库原有测试全部通过。
- 用户自定义的编译器 module（`compilerOptions.modules`）如果以对象字面量自行构造 AST 元素，这类元素只受第 1 层防护覆盖。

##### 残余风险

编译器内部还有其他辅助对象（如 directives、events、attrs 列表中的条目对象），理论上仍可能受原型污染影响。原型污染属于全局性问题，建议业务侧同时：

1. 修复业务代码与依赖中的原型污染源（升级 `lodash`、`qs` 等）；
2. 有条件时在页面入口执行 `Object.freeze(Object.prototype)`；
3. 生产环境尽量使用预编译模板（`vue-loader` / runtime-only 构建），避免运行时编译。

##### 代码修改记录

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

##### 测试用例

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

#### 2.6.16 修复

本小节记录 2.6.16 最终代码相对 2.6.15 的变化。

##### 2.6.15 修复后仍存在的问题

**1. 可枚举污染绕过 AST 防护**

2.6.15 的 `createASTElement()` 返回 `extend(Object.create(null), {...})`，SSR 优化器 `optimizeSiblings()` 同样如此。`extend()` 用 `for-in` 拷贝对象字面量，`for-in` 会同时遍历 `Object.prototype` 上**可枚举**的属性，于是普通赋值的污染（`Object.prototype.staticClass = '...'`，也是不安全深合并写入 `__proto__` 的结果，实际利用最常见）被拷贝成 AST 元素的**自身属性**，`hasOwn()` 检查失效，payload 仍被拼进 render 代码并在挂载时执行。2.6.15 的用例只用了不可枚举污染（`Object.defineProperty`），没有发现这一点。

| 污染方式 | 2.6.15（web / SSR / weex / 挂载） |
| --- | --- |
| 不可枚举：`Object.defineProperty(Object.prototype, 'staticClass', ...)` | 安全 |
| 可枚举：`Object.prototype.staticClass = '...'` | ✖ ✖ ✖ ✖：注入代码，挂载时执行；SSR 编译报错 |

**2. 同一根因下 2.6.15 没有覆盖的攻击面**

对照官方 Vue 3 的同类代码（见下一节），并对 2.6.15 编译器读取的所有字段名、选项名、修饰符名逐一做两种污染，确认以下可利用点：

| 污染的 key | 进入路径 | 后果（2.6.15 实测） |
| --- | --- | --- |
| 事件修饰符、按键别名（如自定义修饰符 `foo`、`enter`） | `genHandler` / `genFilterCode` 查 `modifierCode`、`keyCodes`、`keyNames` | 事件处理函数中拼入 payload |
| `v-for` 解析结果的字段（如 `iterator1`） | `parseFor()` 返回普通对象，经 `extend(el, res)` 合并进节点 | `_l((xs),function(x,i,(payload))...` |
| `for`、`slotScope` 等元素字段 | 文本 / 注释节点仍是普通对象，`genChildren`、插槽过滤会在它们身上读元素字段 | 编译报错（拒绝服务）、文本节点被当作作用域插槽过滤掉 |
| `delimiters` | `createCompiler` 的 `finalOptions = Object.create(baseOptions)`；`$mount` 读 `vm.$options.delimiters`；`mergeOptions` 的 `for-in` 把可枚举污染拷贝进 `$options` | 模板中原本是**纯文本**的内容被当作插值表达式执行：`<p>[[ alert(1) ]]</p>` 生成 `_s(alert(1))` |
| `scopeId` | SSR 编译选项 | 污染值**原样写进 SSR 输出的 HTML**：`<p "><img src=x onerror=alert(1)>>x</p>` |
| `comments` | 编译选项、`$options` | 模板中的注释被保留并输出到页面（信息泄露） |
| `whitespace`、`modules`、`directives`、`staticKeys`、`isReservedTag` 等其他编译选项 | 同上 | 改变生成代码或编译报错 |
| `native`、`right`、`middle`、`capture`、`once`、`passive`、`modifiers`、`params` | 没写修饰符的事件使用共享的 `emptyObject`（继承 `Object.prototype`）作为默认修饰符；事件处理对象是普通对象 | `@click` 被改成 `nativeOn`、`contextmenu`、`mouseup`，或被加上 `!` / `~` / `&` 前缀 |
| `trim`、`number`、`lazy` | `v-model` 没写修饰符时用 `{}` 作默认值并解构 | 改变 `v-model` 生成的代码 |
| 自定义指令名（如 `foo`） | `CodegenState.directives` 是普通对象，查到污染值后当函数调用 | 编译报错 |
| `value` 等 DOM 属性名 | SSR 的 `propsToAttrMap` 是普通对象，查到的值作为属性名写进 HTML | 属性被丢弃，或污染值作为属性名输出 |

可枚举污染还会被 `extend()`、`mergeOptions()` 之类的 `for-in` 拷贝**变成对象的自身属性**，所以只检查 `hasOwn` 不够，创建对象时也不能经过 `for-in`。以上可利用点在 2.6.15 中都能复现，证据见 [CVE-2024-6783 测试报告（2.6.16）](./test-results/CVE-2024-6783-v2.6.16-report.md)。对编译器读取的 137 个键做两种污染扫描，2.6.15 的构建产物上全部有影响（可枚举污染下全部，不可枚举污染下 29 个），其中 4 个注入代码；2.6.16 上全部无影响。

##### 与官方 Vue 3 修复的对照

官方只在 Vue 3 中处理了这类问题。Vue 3 的编译器是重写的（状态机 tokenizer、新的 AST 与 codegen），不能照搬，只借鉴思路，逐项对照：

| 方面 | Vue 3（vuejs/core） | 2.6.15 | 2.6.16 |
| --- | --- | --- | --- |
| AST 字段 | codegen 只读取按节点类型确定的字段，属性值多经 `JSON.stringify` 输出 | AST 元素与属性表无原型，但经 `extend()` 创建；文本 / 注释节点、`v-for` 结果、事件对象仍是普通对象 | 全部是无原型对象且逐个赋值，codegen 的拼接点保留 `hasOwn` 检查 |
| 修饰符 | 数组，用 `makeMap`（无原型对象）白名单判断 | 普通对象，默认值为共享的 `emptyObject` | 修饰符对象、默认空修饰符、`v-model` 默认修饰符都是无原型对象；查表只查自身属性 |
| 编译选项默认值 | `extend({}, defaultParserOptions)`：默认值是自身属性（包括 `delimiters`） | 未处理：`finalOptions` 的原型链通到 `Object.prototype` | `finalOptions` 的原型是 `baseOptions` 的无原型副本；拷贝调用方选项时跳过 `Object.prototype` 上的键（调用方选项对象自己的原型链仍然有效） |
| 组件选项 | 运行时读取 `Component.template`、`Component.delimiters` 不检查自身属性 | 未处理 | `mergeOptions` 不合并 `Object.prototype` 上的键；`$mount` 用 `getOption` 读 `delimiters` / `comments` |
| 查表对象 | 多为 `makeMap` | 未处理 | `CodegenState.directives`、`propsToAttrMap` 改为无原型对象 |

Vue 3 同样没有处理、本次也不处理的两处见“残余风险”。

##### 修复方案

在 2.6.15 的两层防护（拼接点的 `hasOwn` 检查、AST 元素无原型）之上：

**根因加固补全：编译器创建的对象都是无原型对象，且不经过 `for-in` 创建**

- `createASTElement()`、SSR 优化器 `optimizeSiblings()`：改为在 `Object.create(null)` 上**逐个赋值**各属性，不再使用 `extend()`
- 文本节点、插值节点、注释节点：同样逐个赋值的无原型对象
- `parseFor()`、`parseModifiers()` 的结果，`.prop` 简写新建的修饰符对象，`addHandler()` 创建的 `events` / `nativeEvents` 与事件处理对象：无原型对象；没写修饰符时使用冻结的无原型空对象，不再使用共享的 `emptyObject`
- `v-model` 三处 `genModel` 的默认修饰符：无原型对象
- 事件代码生成：`modifierCode`、`keyCodes`、`keyNames` 只查自身属性

**新增：选项与查表对象**

`shared/util` 新增 `isObjectPrototypeKey(obj, key)`（键只在 `Object.prototype` 上，不是对象或其原型链上其他对象的属性）、`getOption()`、`extendOptions()`：

- `createCompiler()`：`finalOptions` 的原型改为 `baseOptions` 的无原型副本（每个编译器只生成一次）；读取 `outputSourceRange`、`modules`、`directives` 用 `getOption`；拷贝其余选项时跳过只在 `Object.prototype` 上的键
- `compileToFunctions()`：调用方选项先拷贝到无原型对象
- `CodegenState`：指令表为无原型对象
- `mergeOptions()`：`for-in` 跳过只在 `Object.prototype` 上的键，不把可枚举污染合并进 `$options`
- `$mount`：`delimiters`、`comments` 用 `getOption` 读取（组件自身及 `Vue.extend` 继承的选项仍然有效）
- SSR `propsToAttrMap`：无原型对象

修复后对编译器读取的 137 个字段名、选项名、修饰符名逐一做可枚举与不可枚举两种污染，web / SSR / weex 三个编译器的生成代码与未污染时**完全相同**（见“测试用例”）。

##### 兼容性影响

- 生成的 render 代码**逐字节不变**（复杂模板与 200,000 组随机模板的编译结果与 2.6.15 一致），对运行时行为没有影响。
- 编译耗时：整体与 2.6.15 基本相同（约 +1%）；带事件处理的小模板约慢 20%（事件处理对象与修饰符改为无原型对象，V8 以字典模式存储），单次编译仍在 0.03 ms 以内，见 CVE 报告的“回归测试”。只影响运行时编译；`vue-loader` 预编译的模板与运行时渲染不受影响。
- `compile()` 返回的 AST 中，文本 / 插值 / 注释节点、`ast.events` / `ast.nativeEvents`、事件处理对象及其 `modifiers`、`v-for` 解析结果也变成无原型对象（AST 元素在 2.6.15 已是），属性不变；需要 `hasOwnProperty` 时改用 `Object.prototype.hasOwnProperty.call(...)`。没写修饰符的事件处理对象不再带 `modifiers` 字段（原来是共享的空对象）。
- 编译选项只忽略**只在 `Object.prototype` 上**的键：调用方选项对象自己的原型链（例如 `Object.create({ delimiters })`）、组件选项、`Vue.extend` 继承的选项都照常生效。

##### 残余风险

全字段扫描确认，2.6.16 的编译器在污染下生成的代码与未污染时完全相同。以下两处在运行时、不在编译器中，Vue 3 同样没有防护，本次不处理：

| 被污染的 key | 影响 | 说明 |
| --- | --- | --- |
| `template` | 没有 `template` / `render` 的根实例挂载时，`$mount` 读到污染的模板字符串并编译执行 | 运行时组件选项；Vue 3 读取 `Component.template` 同样不检查自身属性 |
| `_scopeId` | SSR 渲染时把污染值作为属性名写进 HTML | SSR 运行时读取 `$options._scopeId`；Vue 3 中 `scopeId` 同样来自不检查自身属性的读取 |

原型污染是全局性问题，运行时的各类普通对象同样会读到原型链，无法只靠 Vue 消除。建议业务侧同时：

1. 修复业务代码与依赖中的原型污染源（升级 `lodash`、`qs` 等）；
2. 有条件时在页面入口执行 `Object.freeze(Object.prototype)`；
3. 生产环境尽量使用预编译模板（`vue-loader` / runtime-only 构建），避免运行时编译。

##### 代码修改记录

改动统计（2.6.16 相对 2.6.15）：14 个文件，+163 / -78（不含测试）。完整 diff 见 [`patches/CVE-2024-6783-v2.6.16.patch`](./patches/CVE-2024-6783-v2.6.16.patch)；`events.js`、`parser/index.js` 也有 CVE-2024-9506 的修改，两个补丁按“先 6783、后 9506”的顺序叠加，本补丁中这两个文件是只含本 CVE 修改的状态。

| 文件 | 改动 |
| --- | --- |
| `src/shared/util.js` | 新增 `isObjectPrototypeKey`、`getOption`、`extendOptions` |
| `src/compiler/parser/index.js` | `createASTElement` 改为逐个赋值；文本 / 注释节点、`parseFor`、`parseModifiers`、`.prop` 简写的修饰符对象改为无原型对象 |
| `src/compiler/helpers.js` | `addHandler`：`events` / `nativeEvents`、事件处理对象为无原型对象；默认修饰符改为冻结的无原型空对象 |
| `src/compiler/codegen/events.js` | `modifierCode` / `keyCodes` / `keyNames` 只查自身属性 |
| `src/compiler/codegen/index.js` | `CodegenState` 的指令表为无原型对象 |
| `src/compiler/create-compiler.js` | `finalOptions` 原型为 `baseOptions` 的无原型副本（创建编译器时生成一次）；选项读取与拷贝跳过 `Object.prototype` |
| `src/compiler/to-function.js` | 调用方选项拷贝到无原型对象 |
| `src/compiler/directives/model.js`、`src/platforms/web/compiler/directives/model.js`、`src/platforms/weex/compiler/directives/model.js` | `v-model` 默认修饰符为无原型对象 |
| `src/core/util/options.js` | `mergeOptions` 不合并 `Object.prototype` 上的键 |
| `src/platforms/web/entry-runtime-with-compiler.js` | `$mount` 用 `getOption` 读 `delimiters` / `comments` |
| `src/platforms/web/server/util.js` | `propsToAttrMap` 为无原型对象 |
| `src/server/optimizing-compiler/optimizer.js` | `optimizeSiblings` 中构造的元素改为逐个赋值 |

##### 测试用例

文件：`test/unit/security/cve-2024-6783.spec.js`，由 2.6.15 的 25 个扩充到 272 个。

| 用例组 | 数量 | 内容 |
| --- | ---: | --- |
| 不可枚举污染 + 回归 | 25 | 2.6.15 原有：6 个 key（`staticClass`、`staticStyle`、`classBinding`、`styleBinding`、`v-if`、`:key`）× 4 条路径（web、SSR、weex 编译器，`new Vue({template}).$mount()` 真实执行）；1 个正常 class / style 生成的回归用例 |
| 可枚举污染 | 69 | 9 个 AST 字段 × 4 条路径；`v-for` 结果合并的 3 个字段 × 3 个编译器；事件处理 4 个 key × 两种污染方式 × 3 个编译器 |
| 对象无原型 | 5 | AST 元素、`attrsMap` / `rawAttrsMap`、文本 / 插值 / 注释节点、事件与修饰符对象、SSR template 分组节点 |
| 代码生成回归 | 8 | weex / SSR 的 class、style、v-show、v-bind、scopeId，事件修饰符、按键别名、native 事件、v-for 别名 |
| 全字段扫描 | 12 | 125 个 AST 字段名 / 修饰符 / 属性名 × 两种污染 × 3 个编译器：生成代码中没有原样拼接的污染值（6 个），且生成代码与未污染时完全相同（6 个） |
| 编译选项与默认值 | 153 | 36 个选项名 / 修饰符名 / 指令名 × 4 个编译入口（web、SSR、weex、`Vue.compile`），每个用例覆盖 6 种污染值 × 两种污染方式，生成代码须与未污染时相同（144 个）；`delimiters` / `comments` 挂载不生效、`mergeOptions` 与 `Vue.extend` 不合并污染、组件自身与继承的选项仍然生效、基础选项没有 modules / directives 时的合并、`.prop` 简写的修饰符（两种污染）、事件对象无原型（9 个） |

设计要点（在 2.6.15 的基础上）：
- 每种污染都分不可枚举与可枚举两种方式；可枚举污染与全字段扫描的 payload 带双引号（`Object["MARK"]=1`），据此区分“作为字符串常量输出”（被转义）和“原样拼进代码”；
- 编译选项与默认值、严格扫描要求生成代码与未污染时**完全相同**，同时覆盖“改变行为但不注入”的情况；
- `.prop` 简写由默认关闭的特性开关控制：karma 构建中开关在运行时读取（`test/unit/karma.base.config.js`），用例开启后重新加载 parser 模块。

| 用例组 | 2.6.15 | 2.6.16 |
| --- | --- | --- |
| 不可枚举污染 + 回归（25） | 25 ✔ | 25 ✔ |
| 可枚举污染（69） | **45 ✖** / 24 ✔ | 69 ✔ |
| 对象无原型（5） | **3 ✖** / 2 ✔ | 5 ✔ |
| 代码生成回归（8） | 8 ✔ | 8 ✔ |
| 全字段扫描（12） | **12 ✖** | 12 ✔ |
| 编译选项与默认值（153） | **151 ✖** / 2 ✔ | 153 ✔ |
| **合计（272）** | **211 ✖** / 61 ✔ | **272 ✔** |

2.6.15 上通过的用例：不可枚举污染一组（2.6.15 已修复）；可枚举污染一组中的 24 个——`v-if`、`:key`（读自属性表，属性表在 2.6.15 已是逐个赋值的无原型对象）、`v-for` 的 `value` / `alias`（不会进入生成代码）、SSR 编译器的事件用例（SSR 输出不生成客户端事件处理函数）、不可枚举的 `value`；对象无原型一组中的 AST 元素与属性表、SSR template 分组节点；编译选项与默认值一组中的 2 个回归用例。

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

#### 2.6.15 修复

本小节记录 2.6.15 相对 2.6.14 的修复（2.6.15 发布时的内容，只更新了文件链接）。

##### 修复方案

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

##### 兼容性影响

没有对外行为变化：结束标签的识别规则、文本内容、回调参数与位置信息（`start` / `end`）都与原实现一致，已由 4 个行为等价回归用例和全部原有 parser 用例验证。

##### 代码修改记录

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

##### 测试用例

文件：`test/unit/security/cve-2024-9506.spec.js`，共 9 个用例。

| 类型 | 数量 | 内容 |
| --- | --- | --- |
| 漏洞触发用例 | 5 | 官方 PoC 形态 × `script` / `style` / `textarea`（100,000 个 `<`）；500 个不带 `>` 的 `</textarea`（O(n³) 形态）；完整 `compile()` 路径。断言耗时 < 500ms |
| 行为等价回归用例 | 4 | 结束标签大小写不敏感、可带空白；内容可含 `<`，取第一个结束标签；textarea 忽略首个换行；未闭合标签保持原兜底行为 |

| 结果 | 修复前 | 修复后 |
| --- | --- | --- |
| 漏洞触发用例 | 5 ✖（6,195 / 5,721 / 5,629 / 1,838 / 5,420 ms） | 5 ✔（全部 < 500ms，整套 34 个用例共 0.13 秒） |
| 回归用例 | 4 ✔ | 4 ✔ |

#### 2.6.16 修复

本小节记录 2.6.16 最终代码相对 2.6.15 的变化。

##### 2.6.15 修复后仍存在的问题

2.6.15 只修复了 advisory 点名的 `parseHTML` 结束标签正则。对照官方 Vue 3 的模板编译器（见下一节），并对 2.6.15 编译器中所有作用于模板内容的正则做退化输入实测，发现另外 4 个同类（CWE-1333）的超线性正则。攻击前提相同（攻击者能控制交给运行时编译器的模板）：

| 正则 | 位置 | 退化输入 | 复杂度 | 2.6.15 实测（ChromeHeadless 158） |
| --- | --- | --- | --- | --- |
| `forAliasRE` `/([\s\S]*?)\s+(?:in\|of)\s+([\s\S]*)/` | `parser/index.js` 的 `parseFor` | `v-for` 中大量空白且没有 `in` / `of` | O(n³) | 2,500 个空格：3.4 s |
| `defaultTagRE` `/\{\{((?:.\|\r?\n)+?)\}\}/g`，以及自定义 `delimiters` 生成的同形正则 | `parser/text-parser.js` 的 `parseText` | 文本中大量未闭合的 `{{` | O(n²) | 30,000 个 `{{`：3.6 s |
| `fnInvokeRE` `/\([^)]*?\);*$/` | `codegen/events.js` 的 `genHandler` | 事件处理表达式中大量 `(` | O(n²) | 100,000 个 `(`：3.5 s |
| `modifierRE` `/\.[^.\]]+(?=[^\]]*$)/g` | `parser/index.js` 的 `processAttrs`、`parseModifiers` | 指令名中大量修饰符 | O(n²) | 250,000 个 `.a`：5.2 s |

编译器中其余解析路径（注释、doctype、条件注释、结束标签、属性、动态参数、过滤器、`forIteratorRE` 等）用 80KB 的退化输入逐一实测，耗时都随输入线性增长。

##### 与官方 Vue 3 修复的对照

| 方面 | Vue 3（vuejs/core） | 2.6.15 | 2.6.16 |
| --- | --- | --- | --- |
| 纯文本标签的结束标签 | 状态机 tokenizer，不用正则；结束标签名后必须是 `>` 或空白 | 线性扫描 `findPlainTextEndTag`，保持 2.x 原有的匹配规则（第一个 `</tag` 加其后第一个 `>`） | 不变 |
| 插值 | tokenizer 逐字符匹配分隔符 | 原正则 | 线性扫描 `findInterpolation`，保持原正则的换行规则 |
| 修饰符 | tokenizer 按 `.` 切分 | 原正则 | `matchModifiers` / `stripModifiers`：取最后一个 `]` 之后的部分，用不会回溯的 `/\.[^.]+/g` 切分 |
| 事件处理函数调用判断 | 判断方式不同，没有对应的正则 | 原正则 | 线性函数 `stripInvocation` |
| `v-for` 别名 | **仍使用同一个 `forAliasRE`**（`utils.ts`） | 原正则 | 线性扫描 `matchForAlias` |

架构差异较大，2.6.16 只借鉴“用线性扫描代替可回溯正则”的思路，结果保持与原正则一致。

##### 修复方案

用线性扫描函数替换 4 个正则，结果与原正则**完全等价**，复杂度均为 **O(n)**：

| 函数 | 替换 | 做法 |
| --- | --- | --- |
| `findInterpolation(text, from, open, close, crlf)`（`text-parser.js`） | `defaultTagRE` / `buildRegex` | 从每个 `open` 向后扫描到第一个 `close`；遇到原正则 `.` 不匹配的换行符（`\r`、`\u2028`、` `，默认分隔符时允许 `\r\n`）就失败，并记录失败位置，之后起点落在已扫描范围内的直接跳过，每个字符最多扫描一次 |
| `matchForAlias(exp)`（`parser/index.js`） | `forAliasRE` | 查找第一段“空白 + `in` / `of` + 空白”，返回与原正则相同的分组 |
| `matchModifiers(name)` / `stripModifiers(name)`（`parser/index.js`） | `modifierRE` | 只处理最后一个 `]` 之后的部分（等价于原正则的前瞻），在其中按 `.` 切分 |
| `stripInvocation(value)`（`events.js`） | `fnInvokeRE` | 去掉末尾的 `;`，以 `)` 结尾时找到前一个 `)` 之后的第一个 `(`，去掉这段调用 |

`parseText` 先把参数转成字符串，与原来 `RegExp.test` / `exec` 的隐式转换一致（weex 的 recycle-list 会传入绑定对象）。

**等价性**：每个函数与原正则做了差分对比（300,000 组随机输入，含空分隔符、`\r`、`\u2028` 等特殊分隔符与换行），整个编译器与 2.6.15 的构建对比 200,000 组随机模板（web 与 SSR 编译），结果全部一致。单元测试中保留了固定种子的差分用例。

同样的恶意输入，修复后在 Chrome 中解析都在几十毫秒以内（Node 中最慢的 250,000 个修饰符约 0.1 秒）。

##### 兼容性影响

没有对外行为变化：插值的识别与换行规则、`v-for` 别名、修饰符、事件处理函数的判断结果都与原实现一致，已由差分用例和全部原有用例验证。`parser/index.js` 不再导出 `forAliasRE`（仓库内没有其他使用者）。

##### 残余风险

未发现其他超线性正则。运行时编译的耗时仍随模板大小线性增长，模板来自不可信来源时，建议限制模板长度，或改用预编译模板。

##### 代码修改记录

改动统计（2.6.16 相对 2.6.15）：3 个文件，+146 / -25（不含测试）。完整 diff 见 [`patches/CVE-2024-9506-v2.6.16.patch`](./patches/CVE-2024-9506-v2.6.16.patch)，在 CVE-2024-6783 的 2.6.16 补丁之后应用。

| 文件 | 改动 |
| --- | --- |
| `src/compiler/parser/text-parser.js` | 新增 `findInterpolation()`，`parseText` 改用它；删除 `defaultTagRE`、`buildRegex` 及缓存 |
| `src/compiler/parser/index.js` | 新增 `matchForAlias()`、`matchModifiers()`、`stripModifiers()`；`parseFor`、`processAttrs`、`parseModifiers` 改用它们；删除 `forAliasRE`、`modifierRE` |
| `src/compiler/codegen/events.js` | 新增 `stripInvocation()`，`genHandler` 改用它；删除 `fnInvokeRE` |

##### 测试用例

文件：`test/unit/security/cve-2024-9506.spec.js`，由 2.6.15 的 9 个扩充到 40 个。耗时 ≥ 500ms 判定为命中漏洞。

| 用例组 | 数量 | 内容 |
| --- | ---: | --- |
| parseHTML 漏洞触发与退化形态 | 14 | 2.6.15 原有的官方 PoC 形态 × 3 个标签、500 个不带 `>` 的 `</textarea`、完整 `compile()` 路径；新增三种退化形态 × 3 个标签：大量 `</tag`、大写 `</TAG`、100,000 个 `</` |
| 行为等价回归 | 4 | 2.6.15 原有 |
| parseHTML 差分测试 | 4 | 每个标签 3,000 组固定种子随机输入，与 2.6.14 的正则实现结果逐一对比；textarea 连续换行 |
| 其他解析路径回归 | 5 | 条件注释、doctype、未闭合条件注释、`<p>` / `<li>` 自动闭合、`</br>` / `</p>`、无回调调用 |
| 其他正则：漏洞触发 | 7 | `v-for` 2,500 个空格、12,000 个 `a in`；30,000 个 `{{`、30,000 个自定义分隔符 `[[`；100,000 个 `(`；250,000 个修饰符（事件、`.prop` 简写各 1 个） |
| 其他正则：回归 | 1 | 非字符串参数（weex recycle-list 的绑定对象）与原正则一样转成字符串 |
| 其他正则：差分测试 | 5 | 每项 5,000 组固定种子随机输入，与原正则结果逐一对比：插值（8 组分隔符，含空分隔符）、插值表达式源码、`v-for`、指令修饰符与参数、事件处理函数调用判断 |

| 用例组 | 2.6.15 | 2.6.16 |
| --- | --- | --- |
| parseHTML 相关（27） | 27 ✔ | 27 ✔ |
| 其他正则：漏洞触发（7） | **7 ✖**（单次 2.5 ~ 5.2 秒） | 7 ✔ |
| 其他正则：回归与差分（6） | 6 ✔ | 6 ✔ |
| **合计（40）** | **7 ✖** / 33 ✔ | **40 ✔** |
