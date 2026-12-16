# 安全漏洞浏览器演示用例

把 `test/unit/security/*.spec.js` 中的安全用例改写成可以直接双击打开的页面，按 CVE 拆分，所有文件放在同一个目录。

## 文件

| 文件 | 说明 |
| --- | --- |
| `vue-2.6.14.js` | 未修复源码（基线 `65a333fc`）构建的 `dist/vue.js` |
| `vue-2.6.15.js` | 修复后源码构建的 `dist/vue.js`（版本号已升到 2.6.15） |
| `CVE-2024-6783-v2.6.15-cases.js` | CVE-2024-6783 用例（原型污染 → 模板编译器 XSS） |
| `CVE-2024-6783-v2.6.15-vulnerable.html` | 加载 `vue-2.6.14.js` 运行 CVE-2024-6783 用例 |
| `CVE-2024-6783-v2.6.15-fixed.html` | 加载 `vue-2.6.15.js` 运行 CVE-2024-6783 用例 |
| `CVE-2024-9506-v2.6.15-cases.js` | CVE-2024-9506 用例（parseHTML 低效正则 → ReDoS） |
| `CVE-2024-9506-v2.6.15-vulnerable.html` | 加载 `vue-2.6.14.js` 运行 CVE-2024-9506 用例 |
| `CVE-2024-9506-v2.6.15-fixed.html` | 加载 `vue-2.6.15.js` 运行 CVE-2024-9506 用例 |

同一个 CVE 的 `-vulnerable.html` 和 `-fixed.html` 引用同一个 `{CVE}-cases.js`，**两个文件只有 Vue 的 `<script src>` 这一行不同**。
页面上的版本号、文件名、标题，以及“存在漏洞 / 安全”标记，都在运行时根据实际加载的 Vue 和用例结果填入。

## 使用与预期

直接双击 html 文件（`file://` 方式）即可，不需要启动服务器。

| 页面 | 预期 |
| --- | --- |
| `CVE-2024-6783-v2.6.15-vulnerable.html` | 12 个漏洞触发用例全部 **⚠ 命中漏洞**：编译出的 render 代码中出现注入内容；挂载时注入的代码被执行（每个用例执行 2 次）。弹出 alert；1 个回归用例通过 |
| `CVE-2024-6783-v2.6.15-fixed.html` | 12 个漏洞触发用例全部 **✔ 安全**，回归用例通过，不弹 alert |
| `CVE-2024-9506-v2.6.15-vulnerable.html` | 5 个漏洞触发用例全部 **⚠ 命中漏洞**，每个解析耗时数秒，期间**页面卡住**（这正是漏洞的表现，等它跑完即可）。弹出 alert；4 个回归用例通过 |
| `CVE-2024-9506-v2.6.15-fixed.html` | 5 个漏洞触发用例全部 **✔ 安全**（解析耗时几毫秒），4 个回归用例通过，不弹 alert |

alert 模式通过 URL 参数切换（直接双击打开就是默认模式）：

- 默认（`?alert=first`）：首次命中时 alert 一次，全部跑完后再汇总 alert 一次
- `?alert=all`：每个命中的用例都 alert
- `?alert=none`：不弹 alert，只看页面上的结果

## 用例清单

| CVE | 类型 | 用例 |
| --- | --- | --- |
| CVE-2024-6783 | 漏洞触发 × 12 | 分别污染 `Object.prototype` 上的 `staticClass`、`staticStyle`、`classBinding`、`styleBinding`、`v-if`、`:key` 6 个 key，每个 key 测两种情况：① `Vue.compile` 生成的代码中是否出现注入内容；② `new Vue({ template }).$mount()` 时注入的代码是否被执行 |
| CVE-2024-6783 | 回归 × 1 | 节点自身的 class / style 仍正常生成 |
| CVE-2024-9506 | 漏洞触发 × 5 | 官方 PoC 形态 × script / style / textarea（100,000 个 `<`）、500 个不带 `>` 的 `</textarea`、完整编译恶意模板。耗时 ≥ 500ms 判定为命中 |
| CVE-2024-9506 | 回归 × 4 | 结束标签大小写不敏感、内容可含 `<`、textarea 忽略首个换行、未闭合标签兜底，期望输出取自未修复的 2.6.14 |

与 karma 单元测试的差异：浏览器版 `vue.js` 只包含 web 编译器，SSR 和 weex 编译器的用例只在 karma 测试中运行。

## 新增漏洞时

1. 新建 `{CVE}-cases.js`（可复制现有文件，替换文件头和 `CVE` 常量以及用例部分）；
2. 复制一对现有 html，把文件中的 CVE 编号与描述替换掉，并保证 `-vulnerable.html` 与 `-fixed.html` 除 Vue 引用外完全一致；
3. 修复版 Vue 文件名随版本号变化（见下方版本号规则），所有 `-fixed.html` 都引用最新的修复版。

## 重新生成 Vue 文件

```powershell
# 未修复版：临时撤销补丁，构建后再恢复
git apply -R security-fix/patches/CVE-2024-9506-v2.6.15.patch
git apply -R security-fix/patches/CVE-2024-6783-v2.6.15.patch
node scripts/build.js web-full-dev
Copy-Item dist/vue.js security-fix/demo/vue-2.6.14.js
git apply security-fix/patches/CVE-2024-6783-v2.6.15.patch
git apply security-fix/patches/CVE-2024-9506-v2.6.15.patch

# 修复版（package.json 版本为 2.6.15）
node scripts/build.js web-full-dev
Copy-Item dist/vue.js security-fix/demo/vue-2.6.15.js

# 恢复被构建覆盖的 dist（如果不打算提交构建产物）
git checkout -- dist
```

版本号规则：每次功能 commit 之后，修复版的小版本号才加 1。没有提交之前，无论改多少轮，都保持同一个版本号（本轮是 2.6.15）。
