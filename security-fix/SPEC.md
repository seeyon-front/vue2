# 安全漏洞修复规格（SPEC）

本仓库每次修复安全漏洞都按这份规格执行。规格只规定**流程、产出和约定**，不记录具体漏洞：每个漏洞的研判、修复方案、代码改动和修复时间都写在 [`FIX-LOG.md`](./FIX-LOG.md)，测试结果写在 `test-results/{CVE}-report.md`。**修复新漏洞时不需要修改本文件**，除非流程本身要调整。

## 基本约定

| 项目 | 约定 |
| --- | --- |
| 仓库 | `seeyon-front/vue2`，fork 自 [vuejs/vue](https://github.com/vuejs/vue) 的 **v2.6.14**（提交 `65a333fc`），只修复安全漏洞，不增加新功能 |
| 版本号 | 每次发布 patch 号加 1：2.6.15、2.6.16……。`package.json`、`packages/vue-template-compiler/package.json`、`packages/vue-server-renderer/package.json` 三处必须同步（`vue-template-compiler` 运行时会校验版本一致）。没有发布之前，无论修改多少轮，版本号只加一次 |
| 分支 | 每次发布建一个以版本号命名的分支，**不加前缀**：`v2.6.X`。在该分支上提交，快进合并到 `main`，推送 `main` 和该分支 |
| 标签 | **不打标签**，以分支 `v2.6.X` 标识发布 |
| 提交时机 | **未经确认不 commit、不 push**。修复和测试完成、确认后再提交；推送前再次确认 |
| 提交信息 | 修复提交写成 `fix({CVE 编号}): 描述`，括号里只写 CVE 编号，例如 `fix(CVE-2024-6783): prevent prototype pollution XSS in template compiler`；其他提交按常规写法（`build:`、`docs:`、`test:`、`chore:`）。格式须通过 `scripts/verify-commit-msg.js` 校验。**不加 AI 工具署名**（`Co-Authored-By` 等） |
| 文件命名 | 与单个漏洞相关的文件都以 CVE 编号命名；与整个版本相关的文件以版本号命名（见“文件约定”） |

---

## 修复流程（7 步）

### 步骤 1：漏洞信息采集与研判

| 项目 | 内容 |
| --- | --- |
| 输入 | CVE 编号（来自安全扫描、漏洞通告或依赖告警） |
| 动作 | ① 采集：CVE、GHSA、NVD、原始披露、其他参考链接、披露时间、CWE、CVSS（版本与向量）、影响版本范围、官方是否有 2.x 修复 ② 研判：漏洞位于 Vue 源码还是第三方依赖；对照本仓库源码确认是否受影响；定位根因与受影响的文件 / 函数 ③ 扩展：在同一根因下查找 advisory 没有点名的其他可利用点，一并纳入修复范围 ④ 评估风险等级与利用前提 |
| 产出 | `FIX-LOG.md` 中新增该 CVE 的详情章节：来源与地址、漏洞说明、根因、扩展攻击面 |
| 判定 | 确认受影响才进入步骤 2；确认不受影响时，在 `FIX-LOG.md` 时间线中记录“不受影响”及原因，流程结束 |

### 步骤 2：测试用例准备

| 项目 | 内容 |
| --- | --- |
| 动作 | 编写自动化用例 `test/unit/security/cve-xxxx-xxxx.spec.js`（`test/unit/security/index.js` 会自动收录同目录的 `*.spec.js`，全量入口 `test/unit/index.js` 也会收录） |
| 用例设计 | **漏洞触发用例**：按官方 PoC 和步骤 1 发现的扩展攻击面构造，断言写成“安全时应有的行为”，修复前失败 = 命中漏洞，修复后通过 = 已修复。凡涉及编译器的漏洞，覆盖 web 编译器、SSR 优化编译器、weex 编译器和 `new Vue({ template }).$mount()` 真实执行几条路径；ReDoS 类漏洞以耗时阈值判定。**回归用例**：证明修复不改变正常行为，期望值取自未修复的 2.6.14 |
| 浏览器演示 | 把用例改写成可直接双击打开的页面：`security-fix/demo/{CVE}-cases.js`、`{CVE}-vulnerable.html`、`{CVE}-fixed.html`。两个 html 引用同一个 cases.js，**除 Vue 的 `<script src>` 外完全一致**：vulnerable 引用 `vue-2.6.14.js`，fixed 引用本次的修复版 `vue-2.6.X.js`。命中漏洞时弹出 alert。做法见 `demo/README.md` |
| 判定 | 用例能稳定、自动、无人值守地运行 |

### 步骤 3：修复前基线验证

| 项目 | 内容 |
| --- | --- |
| 动作 | 在未修复的代码上运行安全用例；同时跑一次全量单元测试，记下通过 / 失败数，作为步骤 6 的对比基线 |
| 判定 | 漏洞触发用例**全部失败**（漏洞能稳定复现），回归用例全部通过。有用例没有命中时**停止流程**，回到步骤 1 重新研判 |
| 产出 | `test-results/{CVE}-report.md` 的“修复前”一列，关键输出摘录进报告附录 |

### 步骤 4：漏洞修复实施

| 项目 | 内容 |
| --- | --- |
| 原则 | 最小改动，不重构无关逻辑；对外 API 与生成代码保持不变；优先修根因，同时覆盖步骤 1 发现的扩展攻击面 |
| 动作 | 修改源码，在改动处加注释说明对应的 CVE 编号；`npm run lint`、`npm run flow` 通过；导出补丁 `security-fix/patches/{CVE}.patch` |
| 产出 | `FIX-LOG.md` 该 CVE 章节补充：修复方案、兼容性影响、残余风险、代码修改记录（含完整 diff）、测试用例说明 |

### 步骤 5：修复后漏洞验证

| 项目 | 内容 |
| --- | --- |
| 动作 | 在修复后的代码上运行步骤 2 的同一套用例；从修复后的源码构建 `vue-template-compiler` 等产物，用 PoC 做端到端对比 |
| 判定 | 漏洞触发用例全部通过（不再复现），回归用例保持通过 |
| 产出 | `test-results/{CVE}-report.md` 的“修复后”一列与构建产物对比 |

### 步骤 6：稳定性与回归测试

| 范围 | 方式 | 判定 |
| --- | --- | --- |
| 全量单元测试 | `npm run test:all`（报告写到 `test-results/unit/`） | 与步骤 3 的基线相比没有新增失败 |
| SSR 测试 | 构建 SSR 产物后运行 jasmine（命令见“常用命令”） | 没有新增失败 |
| Weex 测试 | `npm run test:weex` | 没有新增失败 |
| 静态检查 | `npm run lint`、`npm run flow` | 通过 |
| 构建 | `npm run build` | 成功 |
| 性能 | 正常模板编译耗时对比 | 不退化 |

回归失败时退回补丁重新修改。同一版本修复多个 CVE 时只跑一次回归，结果写进这一版每份 CVE 报告的“回归测试”一节，并注明同批的其他 CVE。

### 步骤 7：提交、合并、发布、归档

确认后执行：

1. 从 `main` 建分支 `v2.6.X`。
2. 按以下分组提交（每个提交都应能单独通过测试）：

   | 提交 | 内容 |
   | --- | --- |
   | `chore(...)` / `test(...)`（可选） | 与具体 CVE 无关的工具、配置改动 |
   | `fix({CVE 编号}): ...`，每个 CVE 一个 | 该 CVE 的源码修复、`cve-xxxx-xxxx.spec.js`、`patches/{CVE}.patch`、demo 三个文件、`test-results/{CVE}-report.md` |
   | `build: build 2.6.X` | 三处版本号、`npm run build` 重新构建的产物（`dist/*.js`、`packages/vue-template-compiler/*.js`、`packages/vue-server-renderer/*.js`）、`demo/vue-2.6.X.js`、`test-results/vue-2.6.X-unit-test-report.md`、`FIX-LOG.md` |

3. 重新构建后再跑一次 lint、flow、全量单测、SSR 测试，确认构建产物无误。
4. 快进合并到 `main`；确认后推送 `main` 和 `v2.6.X`。
5. 通知下游把依赖改为 `git+https://github.com/seeyon-front/vue2.git#v2.6.X`（`vue-template-compiler` 需同版本）；漏洞台账更新为“已修复”，记录修复版本。

构建产物说明：本仓库把构建产物纳入版本管理，下游直接使用这些产物（`vue-loader` 读取 `vue-template-compiler/build.js`），**不重新构建，修复就不会生效**。`npm run build` 默认不构建 weex；修复涉及 weex 且需要发布 weex 产物时，另外执行 `npm run build:weex` 并一起提交。

---

## 常用命令

Node 17 及以上版本需要 `--openssl-legacy-provider`（webpack 4 依赖 md4）。下面的 npm 脚本已经内置该参数。

| 用途 | 命令 |
| --- | --- |
| 全量单元测试，生成报告 | `npm run test:all` |
| 全量单元测试 + 覆盖率 | `npm run test:all:cover` |
| 只跑安全用例 | `$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js` |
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
├── patches/{CVE}.patch                  # 每个 CVE 的源码补丁
├── demo/
│   ├── README.md
│   ├── vue-2.6.14.js                    # 未修复基线，所有 -vulnerable.html 共用，不再变化
│   ├── vue-2.6.X.js                     # 最新修复版，所有 -fixed.html 引用它
│   ├── {CVE}-cases.js
│   └── {CVE}-vulnerable.html / {CVE}-fixed.html
└── test-results/
    ├── {CVE}-report.md                  # 修复前后验证 + 回归测试 + 原始输出摘录
    └── vue-2.6.X-unit-test-report.md    # 每个版本的全量单元测试报告

test/unit/security/
├── index.js / karma.security.config.js  # 只跑安全用例
└── cve-xxxx-xxxx.spec.js                # 每个 CVE 的自动化用例
```

- 与单个漏洞相关的文件以 CVE 编号命名；与整个版本相关的文件以版本号命名。不建立按阶段命名的共享文件（如 before-fix.md、regression.md）。
- 完整原始日志不入库：基线提交 + 补丁 + 用例随时可以复现，报告附录只保留关键片段。
- 发布新的修复版后，把所有 `-fixed.html` 中的 `vue-2.6.X.js` 改为新版本，删除旧的修复版文件。

`FIX-LOG.md` 的维护规则：

1. **修复时间线**：每个 CVE 一行，最新的在最上面，写明修复日期、版本（分支）、CVE、漏洞、严重性、修复提交和测试报告。
2. **版本发布记录**：每个版本一节，记录提交列表、验证结果和决定事项。
3. **漏洞详情**：每个 CVE 一节，包含来源与地址、漏洞说明、根因、扩展攻击面、修复方案、兼容性影响、残余风险、代码修改记录、测试用例。

---

## 新增漏洞检查清单

- [ ] 步骤 1：`FIX-LOG.md` 新增 CVE 详情章节（来源、说明、根因、扩展攻击面）
- [ ] 步骤 2：`test/unit/security/cve-xxxx-xxxx.spec.js`；`demo/{CVE}-cases.js`、`{CVE}-vulnerable.html`、`{CVE}-fixed.html`
- [ ] 步骤 3：修复前漏洞触发用例全部命中，记录全量单测基线
- [ ] 步骤 4：源码修复，lint、flow 通过；`patches/{CVE}.patch`；`FIX-LOG.md` 补充修复方案与代码修改记录
- [ ] 步骤 5：修复后用例全部通过；`test-results/{CVE}-report.md`
- [ ] 步骤 6：全量单测、SSR、weex、lint、flow、build、性能
- [ ] 步骤 7：建分支 `v2.6.X`；`fix({CVE})` 提交；三处版本号 + 重新构建 + `vue-2.6.X.js` + `vue-2.6.X-unit-test-report.md`；`FIX-LOG.md` 时间线与版本发布记录；`build: build 2.6.X` 提交；确认后合并、推送
