# Vue 2.6.14 安全补丁修复规格（SPEC）

| 项目 | 内容 |
| --- | --- |
| 仓库 / 分支 | `seeyon-front/vue2` / `main`（基线提交 `65a333fc`） |
| 基线版本 | `vue@2.6.14`（见 `package.json` 第 3 行） |
| 修复范围 | CVE-2024-6783、CVE-2024-9506 |
| 文档状态 | 步骤 1~6 已完成；步骤 7（评审、提交、合并、发布）等待人工确认 |
| 归档目录 | `security-fix/` |
| 提交策略 | **未经确认不 commit**。确认后按 CVE 分别提交，提交信息格式 `fix({CVE 编号}): 描述` |

本规格按 7 步安全修复流水线组织，每一步写明 **输入 / 动作 / 产出 / 判定标准 / 当前状态**。

---

## 步骤 1：漏洞信息采集与研判

### 1.1 CVE-2024-6783：原型污染导致模板编译器 XSS

| 项目 | 内容 |
| --- | --- |
| CVE | CVE-2024-6783 |
| GHSA | [GHSA-g3ch-rx76-35fx](https://github.com/advisories/GHSA-g3ch-rx76-35fx) |
| 来源 / 参考 | [NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-6783)、[HeroDevs](https://www.herodevs.com/vulnerability-directory/cve-2024-6783)、[OSV](https://osv.dev/GHSA-g3ch-rx76-35fx)、[Debian Tracker](https://security-tracker.debian.org/tracker/CVE-2024-6783) |
| 披露时间 | 2024-07-23 |
| CWE | CWE-79（跨站脚本） |
| CVSS | 3.1：4.2 Moderate，`CVSS:3.1/AV:N/AC:H/PR:L/UI:N/S:U/C:L/I:L/A:N` |
| 影响组件 | `vue-template-compiler` >= 2.0.0, < 3.0.0（也包括 `vue` 完整版中内置的运行时编译器、`vue-server-renderer` 的 SSR 优化编译器） |
| 官方补丁 | 无（Vue 2 已 EOL，仅在 Vue 3 中修复） |
| 漏洞类型 | 自研代码漏洞（Vue 源码自身），不是第三方依赖漏洞 |
| 是否命中本分支 | **命中**（步骤 3 已实测复现） |
| 风险等级 | 中。前提是攻击者已经能污染 `Object.prototype`（通常借助业务中另一处原型污染漏洞）。一旦满足，就能在任意使用运行时模板编译的页面里执行任意 JS |

**根因分析**

模板编译器把模板解析成 AST，AST 元素由 `createASTElement()` 以普通对象字面量创建，属性表 `attrsMap` 也是普通对象 `{}`。
codegen 阶段大量使用 `if (el.xxx)`、`el.attrsMap[name]` 读取属性。节点自身没有该属性时，JS 会沿原型链读到 `Object.prototype` 上的值。
codegen 把读到的值**原样拼接**成 render 函数源码，再经 `new Function()` 执行。只要污染了原型，就能把任意代码注入 render 函数。

**受影响文件 / 函数**

| 文件 | 函数 | 问题点 |
| --- | --- | --- |
| `src/platforms/web/compiler/modules/class.js` | `genData` | `el.staticClass`、`el.classBinding` 读到原型链 |
| `src/platforms/web/compiler/modules/style.js` | `genData` | `el.staticStyle`、`el.styleBinding` 读到原型链 |
| `src/platforms/weex/compiler/modules/class.js` | `genData` | 同上（weex 平台） |
| `src/platforms/weex/compiler/modules/style.js` | `genData` | 同上（weex 平台） |
| `src/server/optimizing-compiler/codegen.js` | `elementToOpenTagSegments` | SSR 编译器读取上述 4 个字段 |
| `src/compiler/parser/index.js` | `createASTElement`、`makeAttrsMap`、`rawAttrsMap` | **根因**：AST 元素与属性表带有 `Object.prototype` 原型 |
| `src/server/optimizing-compiler/optimizer.js` | `optimizeSiblings` | SSR 优化器另外以字面量构造了 AST 元素 |

**研判补充（扩展攻击面，同一根因）**

advisory 只点名了 `staticClass` / `staticStyle`。研判中实测（用 2.6.14 的 `vue-template-compiler/build.js`）发现同一根因下还有其他可利用点：

| 污染的 key | 结果 |
| --- | --- |
| `classBinding` / `styleBinding` | 原样注入 `class:` / `style:`，可执行 |
| `v-if` | 经 `getAndRemoveAttr → el.attrsMap['v-if']` 进入 `el.if`，生成 `(PWN)?_c(...):_e()`，**可执行** |
| `:key` | 经 `getBindingAttr → el.attrsMap[':key']` 进入 `el.key`，**可执行** |
| `key` / `ref` | 被注入到 vnode data 中 |

所以只给 4 个字段加判断不能彻底消除这一类问题，需要从根因（AST 原型）一并加固，见步骤 4。

### 1.2 CVE-2024-9506：parseHTML 正则导致 ReDoS

| 项目 | 内容 |
| --- | --- |
| CVE | CVE-2024-9506 |
| GHSA | [GHSA-5j4c-8p2g-v4jx](https://github.com/advisories/GHSA-5j4c-8p2g-v4jx) |
| 来源 / 参考 | [NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-9506)、[HeroDevs](https://www.herodevs.com/vulnerability-directory/cve-2024-9506)、[Red Hat Bugzilla 2318799](https://bugzilla.redhat.com/show_bug.cgi?id=2318799)、[Snyk SNYK-JS-VUE-8219889](https://security.snyk.io/vuln/SNYK-JS-VUE-8219889) |
| 披露时间 | 2024-10-15 |
| CWE | CWE-1333（低效正则表达式复杂度） |
| CVSS | 4.0：2.9 Low，`CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:N/VI:N/VA:L/SC:N/SI:N/SA:N/E:P` |
| 影响组件 | `vue` >= 2.0.0-alpha.1, < 3.0.0-alpha.0（以及 `vue-template-compiler`） |
| 官方补丁 | 2.x 无（仅 3.0.0-alpha.0 及以上） |
| 漏洞类型 | 自研代码漏洞 |
| 是否命中本分支 | **命中**（步骤 3 已实测复现） |
| 风险等级 | 低~中。只要攻击者能控制交给运行时编译器的模板字符串（例如 `template` 来自用户输入或接口），一段 100KB 量级的输入就能阻塞主线程数秒至数十秒。SSR 场景下会阻塞 Node 进程 |

**根因分析**

`src/compiler/parser/html-parser.js` 的 `parseHTML()` 处理纯文本标签（`script` / `style` / `textarea`）的内容时，用正则查找结束标签：

```js
new RegExp('([\\s\\S]*?)(</' + stackedTag + '[^>]*>)', 'i')
```

1. 正则没有锚定开头（`^`），匹配失败时引擎会从**每一个**起始位置重试，每次懒惰扫描到文本末尾，复杂度 **O(n²)**。
2. 内容里有大量 `</tag` 但没有 `>` 时，每个起点、每个 `</tag` 位置都要让 `[^>]*` 扫描到末尾，复杂度 **O(n³)**。

**受影响文件 / 函数**：`src/compiler/parser/html-parser.js` → `parseHTML()`（纯文本标签分支，第 147~167 行）。

---

## 步骤 2：测试用例准备

| 项目 | 内容 |
| --- | --- |
| 测试套件 | `test/unit/security/cve-2024-6783.spec.js`、`test/unit/security/cve-2024-9506.spec.js` |
| 执行入口 | `test/unit/security/index.js` + `test/unit/security/karma.security.config.js` |
| 执行命令 | `$env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js` |
| 自动化 | 全自动，ChromeHeadless 无人值守执行；也会被 `npm run test:unit` 的全量入口 `test/unit/index.js` 自动收录 |

**用例设计**

CVE-2024-6783（正向触发用例 + 边界用例）：
- 正向：分别污染 `staticClass`、`staticStyle`、`classBinding`、`styleBinding`、`v-if`、`:key`，覆盖 web 编译器、SSR 优化编译器、weex 编译器、`new Vue({template}).$mount()` 真实执行 4 条路径。断言为“生成代码中不出现 payload 标记，且挂载时 payload 没有被执行”。
- 边界：模板元素必须带属性（不带属性的 plain 元素不会走 `genData`）；每个用例使用不同模板，避免运行时编译缓存掩盖结果；同时检查 `staticRenderFns`。
- 回归：节点自身的 class / style 仍正常生成。

CVE-2024-9506（正向触发用例 + 边界用例）：
- 正向：官方 PoC 形态（`<script>` 后跟大量 `<`，并以不匹配的结束标签结尾），覆盖 `script` / `style` / `textarea`；`</textarea` 不带 `>` 的 O(n³) 形态；完整 `compile()` 路径。断言耗时 < 500ms。
- 回归（行为等价）：结束标签大小写不敏感、可带空白；内容中可含 `<`，取第一个结束标签；textarea 忽略首个换行；未闭合标签保持原有兜底行为。

**状态**：已完成。

---

## 步骤 3：修复前基线验证

| 项目 | 内容 |
| --- | --- |
| 执行环境 | Windows 11、Node v20.12.2、karma 3.1.4、ChromeHeadless 158、`yarn install --frozen-lockfile --ignore-scripts` |
| 判定标准 | 漏洞触发用例全部失败（= 漏洞可复现）。若有不复现的，停止流程重新研判 |
| 产出 | 按 CVE 写入 `security-fix/test-results/CVE-2024-6783-report.md`、`CVE-2024-9506-report.md` 的“修复前”一列，关键原始输出摘录进报告附录 |
| 结论 | 漏洞触发用例全部命中，回归用例全部通过，满足进入步骤 4 的条件 |
| 全量回归基线 | 修复前跑一次全量单元测试，记下通过 / 失败数，供步骤 6 对比 |

**状态**：已完成。新增的 `v-if` / `:key` 扩展用例已补跑修复前基线（34 个用例：29 个漏洞触发用例全部命中，5 个回归用例通过）；修复前全量单元测试基线为 1,301 ✔ / 21 ✖（21 个全部是新增安全用例）。

---

## 步骤 4：漏洞修复实施

原则：最小改动，不重构无关逻辑；对外 API 与生成代码格式保持不变。

### 4.1 CVE-2024-6783 修复设计（双层防护）

**第 1 层（针对 CVE 点名的字段，显式防护）**：生成代码前只读取节点**自身**属性，用 `shared/util` 中已有的 `hasOwn()` 判断：

| 文件 | 修改 |
| --- | --- |
| `src/platforms/web/compiler/modules/class.js` | `genData`：`el.staticClass` / `el.classBinding` 改为 `hasOwn(el, ...) && el...` |
| `src/platforms/web/compiler/modules/style.js` | `genData`：`el.staticStyle` / `el.styleBinding` 同上 |
| `src/platforms/weex/compiler/modules/class.js` | `genData`：同上 |
| `src/platforms/weex/compiler/modules/style.js` | `genData`：同上 |
| `src/server/optimizing-compiler/codegen.js` | `elementToOpenTagSegments`：只把节点自身的 4 个字段传给 `genClassSegments` / `genStyleSegments` |

**第 2 层（根因加固）**：AST 元素与属性表改为**无原型对象**（`Object.create(null)`），让编译器内部所有 `el.xxx` / `el.attrsMap[xxx]` 读取都不再落到 `Object.prototype` 上：

| 文件 | 修改 |
| --- | --- |
| `src/compiler/parser/index.js` | `createASTElement`：返回 `extend(Object.create(null), {...})`；`rawAttrsMap` 初值改为 `Object.create(null)` |
| `src/compiler/parser/index.js` | `makeAttrsMap`：`const map = Object.create(null)` |
| `src/compiler/parser/index.js` | `outputSourceRange` 下 `rawAttrsMap` 的 `reduce` 初值改为 `Object.create(null)` |
| `src/compiler/parser/index.js` | `el.attrsMap.hasOwnProperty('v-for')` 改为 `hasOwn(el.attrsMap, 'v-for')`（无原型对象上没有 `hasOwnProperty` 方法） |
| `src/server/optimizing-compiler/optimizer.js` | `optimizeSiblings` 中字面量构造的 template 元素同样改为无原型对象 |

**兼容性影响**：`compile()` 返回的 `ast` 及其 `attrsMap` / `rawAttrsMap` 变成无原型对象，属性、结构、生成代码都不变。外部工具如果直接调用 `ast.hasOwnProperty()`，需要改成 `Object.prototype.hasOwnProperty.call(ast, ...)`。仓库内只有一处这样调用，本次已修改。

**残余风险**：编译器内部还有其他辅助对象（如 directives、events 的条目对象），理论上仍可能受原型污染影响。彻底消除原型污染要靠业务侧杜绝污染源（例如冻结 `Object.prototype`、修复业务中的原型污染点）。

### 4.2 CVE-2024-9506 修复设计

把 `parseHTML()` 纯文本标签分支里的正则查找，换成线性的 `indexOf` 扫描，语义与原正则完全等价：

1. 从当前位置起用 `indexOf('</')` 依次查找候选位置，逐个做大小写不敏感比较，看是否紧跟 `stackedTag`，找到第一个 `</tag`（对应原正则的懒惰匹配 + `i` 标志）。
2. 从该位置之后 `indexOf('>')` 找第一个 `>`（对应原正则的 `[^>]*>`）。
3. 若第 1 步或第 2 步找不到，视为“未匹配”，保持原有兜底逻辑（`rest === html`，`endTagLength = 0`）。
4. 文本处理（`<!-- -->` / CDATA 解包、textarea 首个换行忽略、`options.chars` 回调）保持不变。
5. 删除不再使用的 `reCache`。

等价性说明：原正则在位置 0 就能匹配任意长度的前缀，所以只要存在匹配，匹配一定从位置 0 开始，结束标签是第一个“后面还有 `>` 的 `</tag`”。而如果第一个 `</tag` 之后没有 `>`，更靠后的 `</tag` 之后也不会有 `>`，所以“第一个 `</tag` + 其后第一个 `>`”与原正则结果一致。改造后时间复杂度为 O(n)。

### 4.3 本地检查

- `npm run lint`（eslint）：通过
- `npm run flow`（flow 类型检查）：通过（0 errors）
- `npm run build`（rollup 构建）：成功（验证后已恢复 git 中的构建产物）
- 9506 等价性模糊测试：新旧实现在 200,001 组随机输入上结果全部一致

**补丁文件**：`security-fix/patches/CVE-2024-6783.patch`、`security-fix/patches/CVE-2024-9506.patch`

**提交计划（待确认后执行）**：

```
fix(CVE-2024-6783): prevent prototype pollution XSS in template compiler
fix(CVE-2024-9506): avoid ReDoS when parsing unclosed plain-text tags
```

**状态**：已完成（代码修改记录见 `FIX-LOG.md`）。

---

## 步骤 5：修复后漏洞验证

| 项目 | 内容 |
| --- | --- |
| 动作 | 在修复后的代码上执行步骤 2 中的同一套用例 |
| 判定标准 | 全部用例通过：漏洞触发用例不再复现，回归用例保持通过 |
| 产出 | 每个 CVE 一份报告，含修复前后对比：`test-results/CVE-2024-6783-report.md`、`test-results/CVE-2024-9506-report.md`，关键原始输出摘录进报告附录 |

**状态**：已完成。34 / 34 通过，修复前后对比见上述两份 CVE 报告。

---

## 步骤 6：稳定性与回归测试

| 范围 | 命令 / 方式 | 判定 |
| --- | --- | --- |
| 全量单元测试 | karma + ChromeHeadless 运行 `test/unit/index.js`（与 `npm run test:unit` 用例集相同，浏览器换成 ChromeHeadless） | 与修复前基线相比，没有新增失败 |
| SSR 测试 | `npm run test:ssr`（先构建再用 jasmine 运行） | 没有新增失败 |
| Weex 测试 | `npm run test:weex`（先构建再用 jasmine 运行） | 没有新增失败 |
| 静态检查 | `npm run lint`、`npm run flow` | 通过 |
| 构建 | `npm run build` | 成功 |
| 性能 | 9506 用例中的耗时对比；正常模板编译耗时不退化 | 不退化 |

回归失败时：退回补丁，重新修改。

**产出**：写入每份 `test-results/{CVE}-report.md` 的“回归测试”一节。同一批（同一个版本）修复多个 CVE 时只跑一次回归，结果写进这一批的每份 CVE 报告，并注明同批的其他 CVE。

**状态**：已完成。单元测试 1,330 / SSR 155 / Weex 115 全部通过，lint、flow、build 通过，性能无退化（中位数 +0.3%，属于噪声）。

---

## 步骤 7：评审、合并、发布、归档（需人工）

| 动作 | 负责人 | 状态 |
| --- | --- | --- |
| 代码评审（同事 / 安全负责人） | 待指定 | 待办 |
| 提交：分支 `security/v2.6.15` 上 4 个提交（工具、两个 `fix({CVE 编号})`、`build: build 2.6.15`），见 `FIX-LOG.md` 第四节 | – | 已完成 |
| 快进合并到 `main`，推送 `main` 与分支 `security/v2.6.15` | – | 已完成 |
| 版本号升到 2.6.15（package.json、vue-template-compiler、vue-server-renderer 三处同步；每次发布提交后才加 1） | – | 已完成 |
| 重新构建产物（`npm run build`，weex 未构建） | – | 已完成 |
| 版本标识：不打标签，以分支 `security/v2.6.15` 标识本次发布（团队约定） | – | 已完成 |
| 漏洞台账更新为“已修复”，记录修复版本 | 待定 | 待办 |
| 材料归档：`security-fix/` 目录（SPEC、修复日志、补丁、演示、测试报告） | – | 已完成 |

**归档目录结构**

```
security-fix/
├── SPEC.md                         # 本规格
├── FIX-LOG.md                      # 修复日志：CVE 来源、原因、说明、代码修改记录
├── patches/
│   ├── CVE-2024-6783.patch
│   └── CVE-2024-9506.patch
├── demo/                           # 浏览器演示（平铺，直接双击 html 打开）
│   ├── README.md
│   ├── vue-2.6.14.js               # 未修复源码构建
│   ├── vue-2.6.15.js               # 修复后源码构建
│   ├── CVE-2024-6783-cases.js      # 每个 CVE 一个用例脚本
│   ├── CVE-2024-6783-vulnerable.html / CVE-2024-6783-fixed.html
│   ├── CVE-2024-9506-cases.js
│   └── CVE-2024-9506-vulnerable.html / CVE-2024-9506-fixed.html
│                                   # -vulnerable 引用 vue-2.6.14.js、-fixed 引用修复版，其余内容完全一致
└── test-results/
    ├── CVE-2024-6783-report.md     # 步骤 3、5、6：修复前后验证 + 回归 + 原始输出摘录
    ├── CVE-2024-9506-report.md
    └── vue-2.6.15-unit-test-report.md   # 修复版全量单元测试报告（按版本命名：针对整个版本，不属于单个 CVE）
```

完整原始输出（karma / jasmine 日志）不入库：基线 commit + `patches/` + 测试用例随时可以复现，报告附录只保留关键片段。

**后续新增 CVE 的文件约定**（每个 CVE 一组文件，都以 CVE 编号命名，不需要改动已有文件的结构）：

| 文件 | 说明 |
| --- | --- |
| `test/unit/security/cve-xxxx-xxxx.spec.js` | 自动化用例，修复前失败、修复后通过；`index.js` 会自动收录同目录的 `*.spec.js` |
| `security-fix/patches/CVE-XXXX-XXXX.patch` | 该 CVE 的源码补丁 |
| `security-fix/demo/CVE-XXXX-XXXX-cases.js` + `-vulnerable.html` + `-fixed.html` | 浏览器演示，见 `demo/README.md` |
| `security-fix/test-results/CVE-XXXX-XXXX-report.md` | 修复前后验证 + 回归测试 + 原始输出摘录 |
| `security-fix/FIX-LOG.md` | 追加一节该 CVE 的来源、原因、说明、代码修改记录 |
| 提交信息 | 修复提交写成 `fix({CVE 编号}): 描述`，如 `fix(CVE-2024-6783): prevent prototype pollution XSS in template compiler`；括号里只写 CVE 编号，不写模块名。该格式符合 `scripts/verify-commit-msg.js` 的校验 |
| 分支与推送 | 每次发布建分支 `security/v2.6.X`，在分支上提交，快进合并到 `main`，然后推送 `main` 和该分支；**不打标签**；提交信息不加 AI 工具署名（`Co-Authored-By` 等） |

同一批（同一次提交、同一个版本号）修复多个 CVE 时：回归测试只跑一次，结果写进这一批每份 CVE 报告并注明同批 CVE；修复版 Vue 构建为 `vue-2.6.X.js`（X 按 commit 递增），所有 `-fixed.html` 指向最新的修复版，`vue-2.6.14.js` 始终是未修复基线。

`test/unit/security/` 保留：`cve-2024-6783.spec.js`、`cve-2024-9506.spec.js` 是自动化回归用例，会被 `npm run test:unit` 自动收录，并且覆盖 SSR / weex 编译器（浏览器演示覆盖不到）；`index.js`、`karma.security.config.js` 用于只跑安全用例。
