# 安全漏洞修复规格（SPEC）

本仓库每次修复安全漏洞都按这份规格执行。规格只规定**流程、产出和约定**，不记录具体漏洞：每个漏洞的研判、修复方案、代码改动和修复时间都写在 [`FIX-LOG.md`](./FIX-LOG.md)，测试结果写在 `test-results/{CVE}-v2.6.X-report.md`。**修复新漏洞时不需要修改本文件**，除非流程本身要调整。

## 基本约定

| 项目 | 约定 |
| --- | --- |
| 仓库 | `seeyon-front/vue2`，fork 自 [vuejs/vue](https://github.com/vuejs/vue) 的 **v2.6.14**（提交 `65a333fc`），只修复安全漏洞，不增加新功能 |
| 版本号 | 每次发布 patch 号加 1：2.6.15、2.6.16……。`package.json`、`packages/vue-template-compiler/package.json`、`packages/vue-server-renderer/package.json` 三处必须同步（`vue-template-compiler` 运行时会校验版本一致）。没有发布之前，无论修改多少轮，版本号只加一次。**已发布的版本不再改动**：发布后发现的问题，包括某个 CVE 的修复可被绕过或不完整，在下一个版本中修复（例如 2.6.15 已修复的两个 CVE 在 2.6.16 中补全） |
| 分支 | 每次发布建一个以版本号命名的分支，**不加前缀**：`v2.6.X`。在该分支上提交，快进合并到 `main`，推送 `main` 和该分支 |
| 标签 | **不打标签**，以分支 `v2.6.X` 标识发布 |
| 提交时机 | **未经确认不 commit、不 push**。修复和测试完成、确认后再提交；推送前再次确认 |
| 提交信息 | 修复提交写成 `fix({CVE 编号}): 描述`，括号里只写 CVE 编号，例如 `fix(CVE-2024-6783): prevent prototype pollution XSS in template compiler`；其他提交按常规写法（`build:`、`docs:`、`test:`、`chore:`）。格式须通过 `scripts/verify-commit-msg.js` 校验。**不加 AI 工具署名**（`Co-Authored-By` 等） |
| 文件命名 | 与单个漏洞相关的文件以“CVE 编号 + 版本号”命名（`{CVE}-v2.6.X`，同一 CVE 可能在多个版本中修复）；与整个版本相关的文件以版本号命名（见“文件约定”） |
| 记录范围 | `security-fix/` 只记录**每个版本最终代码相对上一版本**（`v2.6.(X-1)`，首个版本为 2.6.14 / `65a333fc`）的变化：补丁、代码修改记录、报告中的“修复前 / 修复后”都是这两个版本的对比。版本内的多轮修改合并进对应 CVE 的记录，不单独记录中间状态；同一 CVE 在多个版本中修复时，每个版本各有一套 `{CVE}-v2.6.X` 文件，各自只记录该版本相对上一版本的变化。修复事项只记录本版本修复的 CVE；测试工具、覆盖率补充等非 CVE 改动只出现在提交列表与测试报告中 |

---

## 修复流程（7 步）

### 步骤 1：漏洞信息采集与研判

| 项目 | 内容 |
| --- | --- |
| 输入 | CVE 编号（来自安全扫描、漏洞通告或依赖告警） |
| 动作 | ① 采集：CVE、GHSA、NVD、原始披露、其他参考链接、披露时间、CWE、CVSS（版本与向量）、影响版本范围、官方是否有 2.x 修复 ② 研判：漏洞位于 Vue 源码还是第三方依赖；对照本仓库源码确认是否受影响；定位根因与受影响的文件 / 函数 ③ 扩展：在同一根因下查找 advisory 没有点名的其他可利用点，一并纳入修复范围 ④ 对照官方：阅读官方在新版本（Vue 3）中的修复与同类代码，对照检查本仓库的修复范围是否完整。Vue 2 与 Vue 3 架构不同，只借鉴思路，不照搬代码；官方同样没有处理的点记为残余风险 ⑤ 评估风险等级与利用前提 |
| 产出 | `FIX-LOG.md` 中新增该 CVE 的详情章节：来源与地址、漏洞说明、根因、扩展攻击面、与官方新版本修复的对照 |
| 判定 | 确认受影响才进入步骤 2；确认不受影响时，在 `FIX-LOG.md` 时间线中记录“不受影响”及原因，流程结束 |

### 步骤 2：测试用例准备

| 项目 | 内容 |
| --- | --- |
| 动作 | 编写自动化用例 `test/unit/security/cve-xxxx-xxxx.spec.js`（`test/unit/security/index.js` 会自动收录同目录的 `*.spec.js`，全量入口 `test/unit/index.js` 也会收录） |
| 用例设计 | **漏洞触发用例**：按官方 PoC 和步骤 1 发现的扩展攻击面构造，断言写成“安全时应有的行为”，修复前失败 = 命中漏洞，修复后通过 = 已修复。凡涉及编译器的漏洞，覆盖 web 编译器、SSR 优化编译器、weex 编译器和 `new Vue({ template }).$mount()` 真实执行几条路径；ReDoS 类漏洞以耗时阈值判定。**回归用例**：证明修复不改变正常行为，期望值取自未修复的 2.6.14；修改了等价实现（如替换正则）时，加入与旧实现逐一对比的差分测试（固定种子的随机输入）。ReDoS 用例的输入规模在 Chrome 中确认：修复前单次解析应在 1 秒以上（Node 与 Chrome 的正则引擎耗时可能差几倍，只在 Node 中测会定得太小），修复后远低于阈值；依赖默认关闭的特性开关的代码，用运行时读取的开关（见 `test/unit/karma.base.config.js`）开启后测试 |
| 原型污染类 | 污染的来源不只是 AST：还要检查编译选项（调用方传入的选项对象、`$options`）、默认值对象（如空修饰符）、查表用的常量对象。同时覆盖两种污染方式：**可枚举**（普通赋值 `Object.prototype.x = ...`，也是不安全深合并写入 `__proto__` 的结果，实际利用最常见）与**不可枚举**（`Object.defineProperty`）。只测其中一种会漏掉 for-in 拷贝之类的问题。判定“注入”时使用带引号的 payload，区分原样拼进代码与被 `JSON.stringify` 转义成字符串两种情况；除点名字段外，对编译器读取的全部字段名做一次污染扫描，要求污染任何一个字段都**不改变生成的代码**（不只是不注入） |
| 浏览器演示 | 把用例改写成可直接双击打开的页面：`security-fix/demo/{CVE}-v2.6.X-cases.js`、`{CVE}-v2.6.X-vulnerable.html`、`{CVE}-v2.6.X-fixed.html`。两个 html 引用同一个 cases.js，**除 Vue 的 `<script src>` 外完全一致**：vulnerable 引用上一版本 `vue-2.6.(X-1).js`（首次修复为 `vue-2.6.14.js`），fixed 引用本版本 `vue-2.6.X.js`。命中漏洞时弹出 alert。做法见 `demo/README.md` |
| 判定 | 用例能稳定、自动、无人值守地运行 |

### 步骤 3：修复前基线验证

| 项目 | 内容 |
| --- | --- |
| 动作 | 在上一版本的代码（`v2.6.(X-1)`，首个版本为 `65a333fc`）上运行安全用例；同时跑一次全量单元测试，记下通过 / 失败数，作为步骤 6 的对比基线。安全用例后来有增加时，用最终的用例在上一版本上重跑（方法见“常用命令”），报告中的“修复前”一列以最终用例为准 |
| 判定 | 漏洞触发用例**全部失败**（漏洞能稳定复现），回归用例全部通过。有用例没有命中时**停止流程**，回到步骤 1 重新研判 |
| 产出 | `test-results/{CVE}-v2.6.X-report.md` 的“修复前”一列，关键输出摘录进报告附录 |

### 步骤 4：漏洞修复实施

| 项目 | 内容 |
| --- | --- |
| 原则 | 最小改动，不重构无关逻辑；对外 API 与生成代码保持不变；优先修根因，同时覆盖步骤 1 发现的扩展攻击面 |
| 动作 | 修改源码，在改动处加注释说明对应的 CVE 编号；`npm run lint`、`npm run flow` 通过；导出补丁 `security-fix/patches/{CVE}-v2.6.X.patch` |
| 多个 CVE 改同一文件 | 补丁按 CVE 在时间线中的修复顺序叠加：第一个 CVE 的补丁从上一版本到“只含该 CVE 修改”的中间状态，下一个 CVE 的补丁从这个中间状态到最终代码。按顺序应用全部补丁必须与最终 `src` 完全一致；`fix(...)` 提交也按同样的顺序、以中间状态提交，每个提交都能单独通过测试 |
| 产出 | `FIX-LOG.md` 该 CVE 章节补充：修复方案、兼容性影响、残余风险、代码修改记录（按文件说明改动，完整 diff 见补丁文件）、测试用例说明 |

### 步骤 5：修复后漏洞验证

| 项目 | 内容 |
| --- | --- |
| 动作 | 在修复后的代码上运行步骤 2 的同一套用例；从修复后的源码构建 `vue-template-compiler` 等产物，用 PoC 做端到端对比 |
| 修改点覆盖率 | `npm run test:changed:cover -- --base <基线>` 只统计相对基线改动过的源码行，要求见“覆盖率要求”第 1 条 |
| 判定 | 漏洞触发用例全部通过（不再复现），回归用例保持通过，修改点覆盖率达标 |
| 产出 | `test-results/{CVE}-v2.6.X-report.md` 的“修复后”一列与构建产物对比；`test-results/vue-2.6.X-changed-code-test-report.md`（修改点单元测试与覆盖率报告） |

### 步骤 6：稳定性与回归测试

| 范围 | 方式 | 判定 |
| --- | --- | --- |
| 全量单元测试与覆盖率 | `npm run test:all:cover`（结果写到 `test-results/unit/`、`test-results/coverage/`） | 与步骤 3 的基线相比没有新增失败；按文件统计的覆盖率达到“覆盖率要求”第 2 条 |
| 修改点覆盖率 | `npm run test:changed:cover -- --base <基线>`（同时跑全量单测，结果写到 `test-results/coverage/changed/`） | 见步骤 5 |
| SSR 测试 | 构建 SSR 产物后运行 jasmine（命令见“常用命令”） | 没有新增失败 |
| Weex 测试 | `npm run test:weex` | 没有新增失败 |
| 静态检查 | `npm run lint`、`npm run flow` | 通过 |
| 构建 | `npm run build` | 成功 |
| 性能 | 正常模板编译耗时对比：两个版本的构建产物交替运行多轮取中位数（顺序运行受机器负载影响很大） | 无明显退化；有可测的代价时，在 CVE 报告与 FIX-LOG 的“兼容性影响”中写明幅度与原因 |

回归失败时退回补丁重新修改。同一版本修复多个 CVE 时只跑一次回归，结果写进这一版每份 CVE 报告的“回归测试”一节，并注明同批的其他 CVE。

### 覆盖率要求

每个版本在步骤 5、6 检查两个层面的单元测试覆盖率，不达标时按下面的规则补充用例。

1. **修改点覆盖率**（`npm run test:changed:cover -- --base <基线>`）：只统计相对基线改动过的源码行，包括仓库覆盖率配置默认不统计的文件（如 `html-parser.js`、weex 目录）。基线：首个版本用 fork 基线 `65a333fc`，之后用上一版本的分支 `v2.6.(X-1)`；已发布版本的补充修复仍以上一版本为基线。改动行的语句、行、函数覆盖率为 **100%**，分支尽量 100%，未覆盖的分支逐条说明原因。
2. **全量按文件覆盖率**（`npm run test:all:cover`，仓库原有的统计范围）：每个源码文件**函数 100%**，**语句、分支、行均不低于 95%**。确实无法覆盖的代码（死代码、只在非浏览器或 weex 构建中成立的分支等）列入全量单测报告的“覆盖率例外”，逐条写明位置与原因。
3. **结果目录**（`test-results/` 不入库）：
   - `test-results/unit/`、`test-results/coverage/`：**当前代码最近一次运行**的结果，每次运行覆盖上一次。`coverage/` 下是全量覆盖率（`html/`、`coverage-summary.json`、`coverage-final.json`），`coverage/changed/` 下是修改点覆盖率；
   - `test-results/v2.6.X-baseline/`：本版本**用例扩充前**的结果：CVE 修复与安全用例完成后、在 `coverage-supplement/` 补充用例之前；
   - `test-results/v2.6.X/`：本版本**用例扩充后**的结果；
   - 两个版本目录都用 `npm run test:archive -- <名称>` 从 `unit/`、`coverage/` 复制得到，结构相同：`unit/`、`coverage/`、`coverage/changed/`。补充用例前先跑一次并归档为 `v2.6.X-baseline`；补充完成后再跑一次并归档为 `v2.6.X`。
4. **补充用例的位置与写法**：
   - 为修改点补充的用例放在对应 CVE 的 `test/unit/security/cve-xxxx-xxxx.spec.js`；为全量覆盖率补充的用例统一放在 `test/unit/coverage-supplement/`，按源码区域分文件（`compiler`、`core`、`web-runtime`、`server-compiler`、`environment`、`production`），顶层 describe 以 `coverage supplement:` 开头。新文件会被 `test/unit/index.js` 自动收录。
   - 用例必须断言行为（返回值、生成代码、DOM、警告），不能只为了执行到某一行；产生的 `console.error` 警告都要用 `toHaveBeenWarned()` 断言。
   - **不为了覆盖率修改 `src/`**，也不新增 `istanbul ignore` 注释。
   - 只在生产模式执行的分支：karma 构建中 `process.env.NODE_ENV` 在运行时读取 `window.__VUE_TEST_NODE_ENV__`（见 `test/unit/karma.base.config.js`），用 `coverage-supplement/helpers.js` 的 `setNodeEnv('production')` 切换，用例结束时恢复。
   - 依赖模块加载时环境的分支（浏览器 UA、`Set`、`requestAnimationFrame`、devtools 钩子、非浏览器环境等）：用 `helpers.js` 的 `patch` 临时伪造环境，在 `isolateModules` 中用 `reload` / `mockModule` 重新加载模块，`evaluateWithoutWindow` 模拟没有 `window` 的环境；用例结束后恢复全局对象与模块缓存，修改了共享状态（如 `config.optionMergeStrategies`、`Vue.prototype`）的要还原。
   - 补充用例后再跑一次全量单测，确认原有用例没有受影响。
5. **报告**：修改点覆盖率写进 `vue-2.6.X-changed-code-test-report.md`；全量覆盖率（用例扩充前与扩充后的对比、按文件结果、覆盖率例外、补充用例清单）写进 `vue-2.6.X-unit-test-report.md`。

### 步骤 7：提交、合并、发布、归档

确认后执行：

1. 从 `main` 建分支 `v2.6.X`。
2. 按以下分组提交（每个提交都应能单独通过测试）：

   | 提交 | 内容 |
   | --- | --- |
   | `chore(...)` / `test(...)`（可选） | 与具体 CVE 无关的工具、配置改动 |
   | `fix({CVE 编号}): ...`，每个 CVE 一个 | 该 CVE 的源码修复、`cve-xxxx-xxxx.spec.js`、`patches/{CVE}-v2.6.X.patch`、demo 三个文件、`test-results/{CVE}-v2.6.X-report.md` |
   | `test: ...`（需要时） | `test/unit/coverage-supplement/` 下为全量覆盖率补充的用例 |
   | `build: build 2.6.X` | 三处版本号、`npm run build` 重新构建的产物（`dist/*.js`、`packages/vue-template-compiler/*.js`、`packages/vue-server-renderer/*.js`）、`demo/vue-2.6.X.js`、`test-results/vue-2.6.X-unit-test-report.md`、`test-results/vue-2.6.X-changed-code-test-report.md`、`FIX-LOG.md` |

3. 重新构建后再跑一次 lint、flow、全量单测、SSR 测试，确认构建产物无误。
4. 快进合并到 `main`；确认后推送 `main` 和 `v2.6.X`。
5. 通知下游把依赖改为 `git+https://github.com/seeyon-front/vue2.git#v2.6.X`（`vue-template-compiler` 需同版本）；漏洞台账更新为“已修复”，记录修复版本。

构建产物说明：本仓库把构建产物纳入版本管理，下游直接使用这些产物（`vue-loader` 读取 `vue-template-compiler/build.js`），**不重新构建，修复就不会生效**。`npm run build` 默认不构建 weex；修复涉及 weex 且需要发布 weex 产物时，另外执行 `npm run build:weex` 并一起提交。

---

## 常用命令

Node 17 及以上版本需要 `--openssl-legacy-provider`（webpack 4 依赖 md4）。下面的 npm 脚本已经内置该参数。

| 用途 | 命令 |
| --- | --- |
| 全量单元测试，生成报告 | `npm run test:all`，结果写到 `test-results/unit/` |
| 全量单元测试 + 覆盖率 | `npm run test:all:cover`，覆盖率在 `test-results/coverage/`（`html/index.html`、`coverage-summary.json`） |
| 只跑安全用例 | `$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js` |
| 修改点覆盖率（同时跑全量单测） | `npm run test:changed:cover -- --base <基线>`，结果写到 `test-results/coverage/changed/`（`changed-coverage.md`、`html/`） |
| 按版本归档结果 | `npm run test:archive -- v2.6.X-baseline`（用例扩充前）/ `npm run test:archive -- v2.6.X`（扩充后），把 `test-results/unit/`、`coverage/` 复制到 `test-results/<名称>/` |
| 只跑全量覆盖率补充用例 | 用例在 `test/unit/coverage-supplement/`，随全量单测一起运行 |
| 在上一版本上运行最终的安全用例（步骤 3 的“修复前”一列） | `git worktree add --detach <临时目录> v2.6.(X-1)`；在临时目录建 `node_modules` 目录联接（`New-Item -ItemType Junction`）指向本仓库的 `node_modules`；把当前的 `test/unit/security/` 下的 spec、`index.js`、`karma.security.config.js` 和 `test/unit/karma.local.config.js` 复制过去；在临时目录执行 `npx karma start test/unit/security/karma.security.config.js`（全量用 `karma.local.config.js`，并调大 `browserNoActivityTimeout`、`browserDisconnectTimeout`、`pingTimeout`：ReDoS 类用例会长时间阻塞浏览器，karma 可能收不到个别结果，缺的结果用构建产物在 Node 中补测并在报告中注明）；完成后先删除目录联接，再 `git worktree remove --force <临时目录>` |
| 构建（不含 weex） | `npm run build` |
| SSR 测试 | `npm run build:ssr`，然后 `node --openssl-legacy-provider node_modules/jasmine/bin/jasmine.js JASMINE_CONFIG_PATH=test/ssr/jasmine.js` |
| Weex 测试 | `npm run test:weex` |
| 构建未修复的基线（演示用 `vue-2.6.14.js`） | 见 `demo/README.md` |

---

## 文件约定

```
security-fix/
├── SPEC.md                              # 本规格（通用，不随漏洞修改）
├── FIX-LOG.md                           # 修复日志：时间线 + 版本发布记录 + 每个 CVE 的详情
├── patches/{CVE}-v2.6.X.patch          # 每个 CVE 在每个版本的源码补丁
├── demo/
│   ├── README.md
│   ├── vue-2.6.14.js                    # 未修复基线，不再变化
│   ├── vue-2.6.X.js                     # 每个修复版各一个，保留
│   ├── {CVE}-v2.6.X-cases.js
│   └── {CVE}-v2.6.X-vulnerable.html / {CVE}-v2.6.X-fixed.html   # 上一版本 / 本版本
└── test-results/
    ├── {CVE}-v2.6.X-report.md           # 修复前后验证 + 回归测试 + 原始输出摘录
    ├── vue-2.6.X-unit-test-report.md    # 每个版本的全量单元测试报告
    └── vue-2.6.X-changed-code-test-report.md  # 每个版本修改点的单元测试与覆盖率报告

test/unit/security/
├── index.js / karma.security.config.js  # 只跑安全用例
├── changed-coverage.js                  # 修改点覆盖率（npm run test:changed:cover）
├── archive-results.js                   # 按版本归档结果（npm run test:archive）
└── cve-xxxx-xxxx.spec.js                # 每个 CVE 的自动化用例

test/unit/coverage-supplement/           # 为全量按文件覆盖率补充的用例（见“覆盖率要求”）
├── helpers.js                           # 生产模式切换、模块重新加载、环境伪造
└── {区域}.spec.js

test-results/                            # 本地结果，不入库
├── unit/                                # 当前代码最近一次运行的单测结果
├── coverage/                            # 当前代码最近一次运行的覆盖率；changed/ 为修改点覆盖率
├── v2.6.X-baseline/{unit,coverage}/     # 本版本用例扩充前（归档）
└── v2.6.X/{unit,coverage}/              # 本版本用例扩充后（归档）
```

- 与单个漏洞相关的文件以 CVE 编号命名；与整个版本相关的文件以版本号命名。不建立按阶段命名的共享文件（如 before-fix.md、regression.md）。
- 完整原始日志不入库：基线提交 + 补丁 + 用例随时可以复现，报告附录只保留关键片段。
- `patches/{CVE}-v2.6.X.patch` 是该 CVE 在本版本最终代码相对上一版本的完整 diff（多个 CVE 改同一文件时按修复顺序叠加，见步骤 4）；版本内多轮修改后重新导出，不保留中间状态的补丁。
- 已发布版本的 `{CVE}-v2.6.X` 文件与 `vue-2.6.X.js` 保留不动，新版本另建一套。

`FIX-LOG.md` 的维护规则：

1. **修复时间线**：每个版本修复的每个 CVE 一行（同一 CVE 在一个版本内只有一行，多次提交都写在“修复提交”中），最新的在最上面，写明修复日期、版本（分支）、CVE、漏洞、严重性、修复提交和测试报告。
2. **版本发布记录**：每个版本一节，记录提交列表、验证结果和决定事项。
3. **漏洞详情**：每个 CVE 一节，包含来源与地址、漏洞说明、根因，以及修复该 CVE 的每个版本一小节（扩展攻击面、与官方修复的对照、修复方案、兼容性影响、残余风险、代码修改记录、测试用例），每小节按该版本最终代码相对上一版本描述；已发布版本的小节不再改写。

---

## 新增漏洞检查清单

- [ ] 步骤 1：`FIX-LOG.md` 新增 CVE 详情章节（来源、说明、根因、扩展攻击面、与官方新版本修复的对照）
- [ ] 步骤 2：`test/unit/security/cve-xxxx-xxxx.spec.js`；`demo/{CVE}-v2.6.X-cases.js`、`{CVE}-v2.6.X-vulnerable.html`、`{CVE}-v2.6.X-fixed.html`
- [ ] 步骤 3：修复前漏洞触发用例全部命中，记录全量单测基线
- [ ] 步骤 4：源码修复，lint、flow 通过；`patches/{CVE}-v2.6.X.patch`；`FIX-LOG.md` 补充修复方案与代码修改记录
- [ ] 步骤 5：修复后用例全部通过；修改点覆盖率达标；`test-results/{CVE}-v2.6.X-report.md`
- [ ] 步骤 6：全量单测、SSR、weex、lint、flow、build、性能；`npm run test:archive -- v2.6.X-baseline` 归档用例扩充前结果；按文件达标（函数 100%，其余 ≥ 95%），不足时在 `test/unit/coverage-supplement/` 补充用例，例外写进报告；`npm run test:archive -- v2.6.X` 归档扩充后结果
- [ ] 步骤 7：建分支 `v2.6.X`；`fix({CVE})` 提交；三处版本号 + 重新构建 + `vue-2.6.X.js` + `vue-2.6.X-unit-test-report.md` + `vue-2.6.X-changed-code-test-report.md`；`FIX-LOG.md` 时间线与版本发布记录；`build: build 2.6.X` 提交；确认后合并、推送
