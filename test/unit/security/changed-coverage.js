/**
 * 修改点覆盖率：只统计“相对基线改动过的源码行”的单元测试覆盖率。
 *
 *   npm run test:changed:cover -- --base <基线提交或分支>
 *
 *   例：2.6.15 相对 fork 基线   npm run test:changed:cover -- --base 65a333fc
 *       2.6.16 相对 2.6.15      npm run test:changed:cover -- --base v2.6.15
 *
 * 步骤：
 *   1. git diff -U0 <base> -- src，取出改动的源码文件与新增 / 修改的行号（对比工作区，
 *      所以未提交的改动也会统计）；
 *   2. 运行全量单元测试（test/unit/karma.local.config.js --coverage），只对这些文件插桩，
 *      其中包括仓库默认不统计的 html-parser.js 与 weex 目录；
 *   3. 把 istanbul 结果映射到改动行，输出：
 *        <out>/changed-coverage.md     修改点覆盖率报告（汇总、按文件、按函数、未覆盖明细）
 *        <out>/changed-coverage.json   同上的机器可读版本
 *        <out>/unit-test-report.md     本次运行的单测结果（unit-test-results.json 同）
 *        <out>/html/                   改动文件的逐行覆盖率（浏览器打开 index.html）
 *
 * 参数：
 *   --base <ref>    必填，对比的基线
 *   --out <dir>     输出目录，默认 test-results/coverage/changed（当前代码本次运行的结果，
 *                   需要按版本保留时用 npm run test:archive 复制）
 *   --skip-run      不重新跑测试，直接用 <out>/coverage-final.json 计算
 *
 * 口径：
 *   - 改动行：diff 中新增或修改后的行（新文件一侧的行号）；
 *   - 语句 / 行：起始行落在改动行上的语句；行覆盖 = 改动行中至少有一条语句被执行的比例；
 *   - 分支：判断条件（if / 三元 / && || 等）起始行落在改动行上，或某个分支起始于改动行，
 *           每个分支走向单独计数；
 *   - 函数：声明在改动行上的函数；
 *   - 改动所在函数：包含改动行的最内层函数，统计其全部语句与分支。
 */
const fs = require('fs')
const path = require('path')
const { execFileSync, spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '../../..')

function parseArgs (argv) {
  const args = { out: 'test-results/coverage/changed', skipRun: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') args.base = argv[++i]
    else if (argv[i] === '--out') args.out = argv[++i]
    else if (argv[i] === '--skip-run') args.skipRun = true
  }
  if (!args.base) {
    console.error('用法：npm run test:changed:cover -- --base <基线提交或分支>')
    process.exit(2)
  }
  args.out = path.resolve(ROOT, args.out)
  return args
}

function git (args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

// { 'src/x.js': Set<lineNumber> }，只含仍然存在的 .js 文件
function changedLines (base) {
  const diff = git(['diff', '-U0', '--no-color', '--no-ext-diff', base, '--', 'src'])
  const files = {}
  let current = null
  diff.split(/\r?\n/).forEach(line => {
    let m
    if ((m = /^\+\+\+ (?:b\/)?(.*)$/.exec(line))) {
      current = m[1] === '/dev/null' ? null : m[1]
      if (current && !/\.js$/.test(current)) current = null
      if (current && !files[current]) files[current] = new Set()
    } else if (current && (m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line))) {
      const start = Number(m[1])
      const count = m[2] === undefined ? 1 : Number(m[2])
      for (let i = 0; i < count; i++) files[current].add(start + i)
    }
  })
  Object.keys(files).forEach(f => {
    if (!files[f].size || !fs.existsSync(path.join(ROOT, f))) delete files[f]
  })
  return files
}

function runKarma (out, files) {
  const karma = path.join(ROOT, 'node_modules/karma/bin/karma')
  const res = spawnSync(process.execPath, [
    '--openssl-legacy-provider', karma, 'start', 'test/unit/karma.local.config.js', '--coverage'
  ], {
    cwd: ROOT,
    stdio: 'inherit',
    env: Object.assign({}, process.env, {
      KARMA_OUTPUT_DIR: out,
      KARMA_COVERAGE_DIR: out,
      KARMA_COVERAGE_INCLUDE: files.join(',')
    })
  })
  return res.status
}

function rel (file) {
  return path.relative(ROOT, file).replace(/\\/g, '/')
}

function pct (covered, total) {
  return total ? Math.round(covered / total * 10000) / 100 : 100
}

function within (loc, line) {
  return loc.start.line <= line && line <= loc.end.line
}

function analyzeFile (cov, lines) {
  const s = cov.s
  const f = cov.f
  const b = cov.b

  // 整个文件
  const whole = { statements: [0, 0], branches: [0, 0], functions: [0, 0], lines: [0, 0] }
  const lineHits = {}
  Object.keys(cov.statementMap).forEach(id => {
    whole.statements[1]++
    if (s[id] > 0) whole.statements[0]++
    const l = cov.statementMap[id].start.line
    lineHits[l] = Math.max(lineHits[l] || 0, s[id])
  })
  Object.keys(lineHits).forEach(l => {
    whole.lines[1]++
    if (lineHits[l] > 0) whole.lines[0]++
  })
  Object.keys(cov.branchMap).forEach(id => {
    b[id].forEach(n => {
      whole.branches[1]++
      if (n > 0) whole.branches[0]++
    })
  })
  Object.keys(cov.fnMap).forEach(id => {
    whole.functions[1]++
    if (f[id] > 0) whole.functions[0]++
  })

  // 改动行
  const changed = { statements: [0, 0], branches: [0, 0], functions: [0, 0], lines: [0, 0] }
  const uncovered = []
  const changedLineHits = {}
  Object.keys(cov.statementMap).forEach(id => {
    const l = cov.statementMap[id].start.line
    if (!lines.has(l)) return
    changed.statements[1]++
    if (s[id] > 0) changed.statements[0]++
    else uncovered.push({ line: l, kind: '语句' })
    changedLineHits[l] = Math.max(changedLineHits[l] || 0, s[id])
  })
  Object.keys(changedLineHits).forEach(l => {
    changed.lines[1]++
    if (changedLineHits[l] > 0) changed.lines[0]++
  })
  const changedBranches = []
  Object.keys(cov.branchMap).forEach(id => {
    const br = cov.branchMap[id]
    const onChanged = lines.has(br.loc.start.line) ||
      br.locations.some(loc => loc && loc.start && lines.has(loc.start.line))
    if (!onChanged) return
    const arms = b[id].map((n, i) => ({ arm: i, hits: n }))
    changedBranches.push({ line: br.loc.start.line, type: br.type, arms })
    arms.forEach(a => {
      changed.branches[1]++
      if (a.hits > 0) changed.branches[0]++
      else uncovered.push({ line: br.loc.start.line, kind: '分支 ' + br.type + ' #' + a.arm })
    })
  })
  Object.keys(cov.fnMap).forEach(id => {
    const fn = cov.fnMap[id]
    if (!lines.has(fn.decl.start.line)) return
    changed.functions[1]++
    if (f[id] > 0) changed.functions[0]++
    else uncovered.push({ line: fn.decl.start.line, kind: '函数 ' + fn.name })
  })

  // 改动所在的最内层函数
  const fnIds = Object.keys(cov.fnMap)
  const touched = {}
  lines.forEach(line => {
    let best = null
    fnIds.forEach(id => {
      const loc = cov.fnMap[id].loc
      if (!within(loc, line)) return
      if (!best || (loc.end.line - loc.start.line) < (cov.fnMap[best].loc.end.line - cov.fnMap[best].loc.start.line)) {
        best = id
      }
    })
    if (best !== null) touched[best] = true
  })
  const functions = Object.keys(touched).map(id => {
    const fn = cov.fnMap[id]
    const st = [0, 0]
    const br = [0, 0]
    const missed = {}
    Object.keys(cov.statementMap).forEach(sid => {
      if (within(fn.loc, cov.statementMap[sid].start.line)) {
        st[1]++
        if (s[sid] > 0) st[0]++
        else missed[cov.statementMap[sid].start.line] = true
      }
    })
    Object.keys(cov.branchMap).forEach(bid => {
      if (within(fn.loc, cov.branchMap[bid].loc.start.line)) {
        b[bid].forEach(n => {
          br[1]++
          if (n > 0) br[0]++
          else missed[cov.branchMap[bid].loc.start.line] = true
        })
      }
    })
    return {
      name: fn.name,
      line: fn.decl.start.line,
      calls: f[id],
      statements: st,
      branches: br,
      uncoveredLines: Object.keys(missed).map(Number).sort((x, y) => x - y)
    }
  }).sort((x, y) => x.line - y.line)

  uncovered.sort((x, y) => x.line - y.line)
  return { whole, changed, functions, branches: changedBranches, uncovered }
}

function sum (list, key, field) {
  return list.reduce((acc, item) => {
    acc[0] += item[key][field][0]
    acc[1] += item[key][field][1]
    return acc
  }, [0, 0])
}

function cell (pair) {
  return pair[1] ? pct(pair[0], pair[1]) + '%（' + pair[0] + ' / ' + pair[1] + '）' : '–'
}

function toMarkdown (report) {
  const out = []
  out.push('# 修改点单元测试覆盖率', '')
  out.push('| 项目 | 内容 |', '| --- | --- |')
  out.push('| 基线 | `' + report.base + '`（' + report.baseCommit + '） |')
  out.push('| 对比 | 工作区（HEAD `' + report.headCommit + '`' + (report.dirty ? '，含未提交改动' : '') + '） |')
  out.push('| 生成时间 | ' + report.generatedAt + ' |')
  out.push('| 单元测试 | ' + (report.tests ? report.tests.passed + ' / ' + report.tests.total + ' 通过，失败 ' + report.tests.failed : '未读取到') + ' |')
  out.push('')
  out.push('## 汇总', '')
  out.push('| 范围 | 语句 | 分支 | 函数 | 行 |', '| --- | --- | --- | --- | --- |')
  ;['changed', 'whole'].forEach(key => {
    const label = key === 'changed' ? '**改动行**' : '改动文件（整个文件）'
    out.push('| ' + label + ' | ' + ['statements', 'branches', 'functions', 'lines']
      .map(field => cell(sum(report.files, key, field))).join(' | ') + ' |')
  })
  out.push('')
  out.push('## 按文件', '')
  out.push('| 文件 | 改动行数 | 改动行：语句 | 改动行：分支 | 改动行：行 | 整个文件：语句 | 整个文件：分支 |',
    '| --- | ---: | --- | --- | --- | --- | --- |')
  report.files.forEach(r => {
    out.push('| `' + r.file + '` | ' + r.changedLineCount + ' | ' + cell(r.changed.statements) + ' | ' +
      cell(r.changed.branches) + ' | ' + cell(r.changed.lines) + ' | ' + cell(r.whole.statements) + ' | ' +
      cell(r.whole.branches) + ' |')
  })
  out.push('')
  out.push('## 改动所在函数', '')
  out.push('| 文件 | 函数（行） | 调用次数 | 语句 | 分支 | 未覆盖的行 |', '| --- | --- | ---: | --- | --- | --- |')
  report.files.forEach(r => {
    r.functions.forEach(fn => {
      out.push('| `' + r.file + '` | `' + fn.name + '`（' + fn.line + '） | ' + fn.calls + ' | ' +
        cell(fn.statements) + ' | ' + cell(fn.branches) + ' | ' + (fn.uncoveredLines.join('、') || '–') + ' |')
    })
  })
  out.push('')
  out.push('## 改动行上的分支', '')
  out.push('| 文件 | 行 | 类型 | 各分支执行次数 |', '| --- | ---: | --- | --- |')
  report.files.forEach(r => {
    r.branches.forEach(br => {
      out.push('| `' + r.file + '` | ' + br.line + ' | ' + br.type + ' | ' +
        br.arms.map(a => '#' + a.arm + '：' + a.hits).join('，') + ' |')
    })
  })
  out.push('')
  const uncovered = []
  report.files.forEach(r => r.uncovered.forEach(u => uncovered.push('- `' + r.file + ':' + u.line + '` ' + u.kind)))
  out.push('## 改动行中未覆盖的部分（' + uncovered.length + '）', '')
  out.push(uncovered.length ? uncovered.join('\n') : '无。', '')
  return out.join('\n')
}

function main () {
  const args = parseArgs(process.argv.slice(2))
  const changed = changedLines(args.base)
  const files = Object.keys(changed).sort()
  if (!files.length) {
    console.log('相对 ' + args.base + ' 没有改动的 src/*.js 文件')
    return
  }
  console.log('改动的源码文件（' + files.length + '）：\n  ' + files.join('\n  '))

  let karmaStatus = 0
  if (!args.skipRun) {
    karmaStatus = runKarma(args.out, files)
  }
  const covFile = path.join(args.out, 'coverage-final.json')
  if (!fs.existsSync(covFile)) {
    console.error('没有找到 ' + rel(covFile))
    process.exit(1)
  }
  const coverage = JSON.parse(fs.readFileSync(covFile, 'utf8'))
  const byFile = {}
  Object.keys(coverage).forEach(k => {
    byFile[rel(coverage[k].path || k)] = coverage[k]
  })

  const results = files.map(file => {
    const cov = byFile[file]
    if (!cov) {
      return { file, changedLineCount: changed[file].size, missing: true }
    }
    const a = analyzeFile(cov, changed[file])
    return Object.assign({ file, changedLineCount: changed[file].size, changedLines: Array.from(changed[file]).sort((x, y) => x - y) }, a)
  })
  const missing = results.filter(r => r.missing).map(r => r.file)
  if (missing.length) {
    console.error('以下改动文件没有被任何单元测试加载，未产生覆盖率：\n  ' + missing.join('\n  '))
  }

  let tests = null
  const resultsFile = path.join(args.out, 'unit-test-results.json')
  if (fs.existsSync(resultsFile)) {
    tests = JSON.parse(fs.readFileSync(resultsFile, 'utf8')).summary
  }
  const report = {
    base: args.base,
    baseCommit: git(['rev-parse', '--short', args.base]).trim(),
    headCommit: git(['rev-parse', '--short', 'HEAD']).trim(),
    dirty: !!git(['status', '--porcelain', '--', 'src', 'test']).trim(),
    generatedAt: new Date().toISOString(),
    tests,
    files: results.filter(r => !r.missing),
    missing
  }
  fs.mkdirSync(args.out, { recursive: true })
  fs.writeFileSync(path.join(args.out, 'changed-coverage.json'), JSON.stringify(report, null, 2))
  fs.writeFileSync(path.join(args.out, 'changed-coverage.md'), toMarkdown(report))

  const c = report.files
  console.log('\n改动行覆盖率：语句 ' + cell(sum(c, 'changed', 'statements')) +
    '，分支 ' + cell(sum(c, 'changed', 'branches')) +
    '，函数 ' + cell(sum(c, 'changed', 'functions')) +
    '，行 ' + cell(sum(c, 'changed', 'lines')))
  console.log('报告：' + rel(path.join(args.out, 'changed-coverage.md')))
  process.exit(karmaStatus || (missing.length ? 1 : 0))
}

main()
