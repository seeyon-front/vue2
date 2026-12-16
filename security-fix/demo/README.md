# 安全漏洞浏览器演示用例

把 `test/unit/security/*.spec.js` 中的安全用例改写成可以直接双击打开的页面，按“CVE + 修复版本”拆分，所有文件放在同一个目录。

## 文件

| 文件 | 说明 |
| --- | --- |
| `vue-2.6.14.js` | 未修复源码（基线 `65a333fc`）构建的 `dist/vue.js` |
| `vue-2.6.15.js` | 2.6.15（分支 `v2.6.15`）构建的 `dist/vue.js` |
| `vue-2.6.16.js` | 2.6.16（分支 `v2.6.16`）构建的 `dist/vue.js` |
| `{CVE}-v2.6.15-cases.js` | 2.6.15 发布时的用例（CVE-2024-6783：12 个漏洞触发 + 1 个回归；CVE-2024-9506：5 + 4） |
| `{CVE}-v2.6.15-vulnerable.html` / `-fixed.html` | 加载 `vue-2.6.14.js` / `vue-2.6.15.js` 运行上面的用例 |
| `{CVE}-v2.6.16-cases.js` | 2.6.16 的用例（CVE-2024-6783：38 + 3；CVE-2024-9506：9 + 5），与当前的 karma 用例对应 |
| `{CVE}-v2.6.16-vulnerable.html` / `-fixed.html` | 加载上一版本 `vue-2.6.15.js` / `vue-2.6.16.js` 运行上面的用例 |

`{CVE}` 为 `CVE-2024-6783`（原型污染 → 模板编译器代码注入 / XSS）或 `CVE-2024-9506`（模板编译器低效正则 → ReDoS）。

同一组的 `-vulnerable.html` 和 `-fixed.html` 引用同一个 cases.js，**两个文件只有 Vue 的 `<script src>` 这一行不同**。
页面上的版本号、文件名、标题，以及“存在漏洞 / 安全”标记，都在运行时根据实际加载的 Vue 和用例结果填入。

## 使用与预期

直接双击 html 文件（`file://` 方式）即可，不需要启动服务器。

| 页面 | 预期（Chrome 实测） |
| --- | --- |
| `CVE-2024-6783-v2.6.16-vulnerable.html` | 38 个漏洞触发用例中 **19 个 ⚠ 命中漏洞**：可枚举污染绕过 2.6.15 的防护（`staticClass` 等字段，挂载时注入代码被执行）、`delimiters` 把普通文本变成代码、事件与指令默认值被改写；其余 19 个是 2.6.15 已修复的用例，显示安全。弹出 alert；3 个回归用例通过 |
| `CVE-2024-6783-v2.6.16-fixed.html` | 38 个漏洞触发用例全部 **✔ 安全**，3 个回归用例通过，不弹 alert |
| `CVE-2024-9506-v2.6.16-vulnerable.html` | 9 个漏洞触发用例中 **4 个 ⚠ 命中漏洞**（`v-for`、插值、事件处理函数、修饰符，每个 2~5 秒，期间**页面卡住**），parseHTML 的 5 个在 2.6.15 已修复、显示安全。弹出 alert；5 个回归用例通过 |
| `CVE-2024-9506-v2.6.16-fixed.html` | 9 个漏洞触发用例全部 **✔ 安全**（解析耗时几毫秒到二十几毫秒），5 个回归用例通过，不弹 alert |
| `CVE-2024-6783-v2.6.15-vulnerable.html` / `-fixed.html` | 2.6.14 上 12 个漏洞触发用例全部命中；2.6.15 上全部安全 |
| `CVE-2024-9506-v2.6.15-vulnerable.html` / `-fixed.html` | 2.6.14 上 5 个漏洞触发用例全部命中（页面卡住数秒）；2.6.15 上全部安全 |

alert 模式通过 URL 参数切换（直接双击打开就是默认模式）：

- 默认（`?alert=first`）：首次命中时 alert 一次，全部跑完后再汇总 alert 一次
- `?alert=all`：每个命中的用例都 alert
- `?alert=none`：不弹 alert，只看页面上的结果

## 2.6.16 用例清单

| CVE | 类型 | 用例 |
| --- | --- | --- |
| CVE-2024-6783 | 漏洞触发 × 38 | 两种污染方式（可枚举的普通赋值 `Object.prototype[key] = ...`、不可枚举的 `defineProperty`）× 8 个 key（`staticClass`、`staticStyle`、`classBinding`、`styleBinding`、`v-if`、`:key`、`component`、`slotScope`），每个 key 测：① `Vue.compile` 生成的代码中是否出现注入内容；② `new Vue({ template }).$mount()` 时注入的代码是否被执行（`slotScope` 只测 ①）。另有两种污染方式下各 4 个：编译带 `@keyup.enter` 的模板；污染 `delimiters = ['@@', '@@']` 后编译 / 挂载含普通文本的模板（文本不应变成代码）；污染 `native`、`right`、`capture`、`once`、`modifiers`、自定义指令名后编译（事件与指令不应被改写） |
| CVE-2024-6783 | 回归 × 3 | 节点自身的 class / style 仍正常生成；事件修饰符与按键别名仍正常生成；组件自身的 `delimiters` 仍然生效 |
| CVE-2024-9506 | 漏洞触发 × 9 | 官方 PoC 形态 × script / style / textarea（100,000 个 `<`）、500 个不带 `>` 的 `</textarea`、完整编译恶意模板；同类的其他正则：`v-for` 表达式含 2,500 个空格且没有 in / of、30,000 个未闭合的 `{{`、事件处理函数中 100,000 个 `(`、事件名带 250,000 个修饰符。耗时 ≥ 500ms 判定为命中 |
| CVE-2024-9506 | 回归 × 5 | 结束标签大小写不敏感、内容可含 `<`、textarea 忽略首个换行、未闭合标签兜底、v-for / 插值 / 事件处理函数 / 修饰符的解析结果，期望输出取自未修复的 2.6.14 |

与 karma 单元测试的差异：浏览器版 `vue.js` 只包含 web 编译器，SSR 和 weex 编译器的用例（包括 SSR 的 `scopeId`）只在 karma 测试中运行。

双击打开时，部分浏览器内置的预览不允许 `file://` 页面加载同目录的脚本，此时可以在本目录运行 `python -m http.server`，再访问 `http://127.0.0.1:8000/`。

## 新版本修复时

1. 新建 `{CVE}-v2.6.X-cases.js`（可复制该 CVE 最近一个版本的文件，更新文件头与用例部分），与 karma 用例保持一致；
2. 复制一对 html，改名为 `{CVE}-v2.6.X-vulnerable.html` / `-fixed.html`，把引用的 cases.js、页面中的文件名替换掉：`-vulnerable.html` 引用上一版本 `vue-2.6.(X-1).js`（首次修复的 CVE 引用 `vue-2.6.14.js`），`-fixed.html` 引用 `vue-2.6.X.js`，两个文件除 Vue 引用外完全一致；
3. 已发布版本的文件与 `vue-2.6.X.js` 保留不动。

## 重新生成 Vue 文件

```powershell
# 某个已发布版本：在临时 worktree 中检出该版本的分支并构建（未修复版检出 65a333fc，复制为 vue-2.6.14.js）
git worktree add --detach ..\vue2-tmp v2.6.15
New-Item -ItemType Junction -Path ..\vue2-tmp\node_modules -Target (Resolve-Path node_modules)
Push-Location ..\vue2-tmp; node scripts/build.js web-full-dev; Pop-Location
Copy-Item ..\vue2-tmp\dist\vue.js security-fix/demo/vue-2.6.15.js
(Get-Item ..\vue2-tmp\node_modules).Delete(); git worktree remove --force ..\vue2-tmp

# 当前版本（package.json 版本为 2.6.16）
node scripts/build.js web-full-dev
Copy-Item dist/vue.js security-fix/demo/vue-2.6.16.js
```

版本号规则：没有发布之前，无论改多少轮，都保持同一个版本号；已发布的版本不再改动，后续修复（包括同一 CVE 的补全）进入下一个版本（见 `../SPEC.md`）。
