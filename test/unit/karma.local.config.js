/**
 * 本地运行全量单元测试，并把结果写成文件。
 *
 *   npm run test:all          # 运行全部单测，生成测试报告
 *   npm run test:all:cover    # 同上，并生成代码覆盖率报告
 *
 * 与 karma.unit.config.js 的区别：
 * - 只用本机 Chrome（ChromeHeadless），不需要 Firefox / Safari；
 * - 除控制台输出外，把当前代码本次运行的结果写到 test-results/（每次运行覆盖上一次）：
 *     unit/unit-test-report.md     汇总、按顶层 describe 统计、失败详情
 *     unit/unit-test-results.json  每个用例的结果（suite、名称、状态、耗时、失败信息）
 *     coverage/                    覆盖率报告（仅 --coverage 时生成，html/index.html 可直接打开）
 *   需要按版本保留时用 npm run test:archive 复制到 test-results/v<版本号>[-baseline]/。
 *
 * 环境变量（供 test/unit/security/changed-coverage.js 使用，平时不需要设置）：
 *   KARMA_OUTPUT_DIR         单测结果目录，默认 test-results/unit
 *   KARMA_COVERAGE_DIR       覆盖率目录，默认 test-results/coverage
 *   KARMA_COVERAGE_INCLUDE   只统计这些源码文件的覆盖率（逗号分隔，相对仓库根目录）；
 *                            设置后不再使用下面的默认排除列表
 */
const fs = require('fs')
const path = require('path')
const base = require('./karma.base.config.js')

const ROOT = path.resolve(__dirname, '../..')
const VERSION = require(path.join(ROOT, 'package.json')).version
const OUTPUT_DIR = path.resolve(ROOT, process.env.KARMA_OUTPUT_DIR || 'test-results/unit')
const COVERAGE_DIR = path.resolve(ROOT, process.env.KARMA_COVERAGE_DIR || 'test-results/coverage')
const COVERAGE_REL = path.relative(ROOT, COVERAGE_DIR).replace(/\\/g, '/')

function ResultFileReporter (config, logger) {
  const log = logger.create('reporter.result-file')
  let specs = []
  let errors = []
  let startedAt = null

  this.onRunStart = function () {
    specs = []
    errors = []
    startedAt = new Date()
  }

  this.onBrowserError = function (browser, error) {
    errors.push({ browser: browser.name, error: String(error) })
  }

  this.onSpecComplete = function (browser, result) {
    specs.push({
      browser: browser.name,
      suite: result.suite,
      name: result.description,
      status: result.skipped ? 'skipped' : (result.success ? 'passed' : 'failed'),
      time: result.time,
      log: result.log
    })
  }

  this.onRunComplete = function (browsers, results) {
    const finishedAt = new Date()
    const count = status => specs.filter(s => s.status === status).length
    const summary = {
      total: specs.length,
      passed: count('passed'),
      failed: count('failed'),
      skipped: count('skipped'),
      browserErrors: errors.length,
      disconnected: !!results.disconnected,
      success: results.exitCode === 0 && count('failed') === 0
    }
    const meta = {
      vueVersion: VERSION,
      node: process.version,
      browsers: browsers.map(b => b.name),
      startedAt: startedAt && startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: startedAt ? finishedAt - startedAt : null,
      coverage: !!config.coverage
    }

    fs.mkdirSync(OUTPUT_DIR, { recursive: true })
    fs.writeFileSync(
      path.join(OUTPUT_DIR, 'unit-test-results.json'),
      JSON.stringify({ meta, summary, errors, specs }, null, 2)
    )
    fs.writeFileSync(path.join(OUTPUT_DIR, 'unit-test-report.md'), toMarkdown(meta, summary, errors, specs))
    log.info('Test report written to ' + path.relative(ROOT, OUTPUT_DIR).replace(/\\/g, '/') + '/')
  }
}
ResultFileReporter.$inject = ['config', 'logger']

function pad (n) {
  return n < 10 ? '0' + n : String(n)
}

function formatTime (iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
    pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
}

function toMarkdown (meta, summary, errors, specs) {
  const lines = []
  lines.push('# Vue ' + meta.vueVersion + ' 单元测试报告', '')
  lines.push('| 项目 | 内容 |', '| --- | --- |')
  lines.push('| 结论 | ' + (summary.success ? '**通过**' : '**未通过**') + ' |')
  lines.push('| 执行时间 | ' + formatTime(meta.startedAt) + ' ~ ' + formatTime(meta.finishedAt) +
    '（' + (meta.durationMs / 1000).toFixed(1) + ' 秒） |')
  lines.push('| 运行环境 | Node ' + meta.node + '，' + meta.browsers.join('、') + ' |')
  lines.push('| 测试范围 | `test/unit/index.js`（test/unit 下全部 `*.spec.js`） |')
  lines.push('| 覆盖率 | ' + (meta.coverage ? '已生成：`' + COVERAGE_REL + '/html/index.html`、`' + COVERAGE_REL + '/coverage-summary.json`' : '未生成（使用 `npm run test:all:cover` 生成）') + ' |')
  lines.push('')

  lines.push('## 汇总', '')
  lines.push('| 总数 | 通过 | 失败 | 跳过 | 浏览器错误 |', '| ---: | ---: | ---: | ---: | ---: |')
  lines.push('| ' + [summary.total, summary.passed, summary.failed, summary.skipped, summary.browserErrors].join(' | ') + ' |')
  lines.push('')
  if (summary.disconnected) {
    lines.push('> 运行过程中浏览器断开，结果不完整。', '')
  }

  if (errors.length) {
    lines.push('## 浏览器错误', '')
    errors.forEach(e => {
      lines.push('- ' + e.browser + '：', '', '```text', e.error, '```', '')
    })
  }

  const failed = specs.filter(s => s.status === 'failed')
  lines.push('## 失败用例（' + failed.length + '）', '')
  if (!failed.length) {
    lines.push('无。', '')
  } else {
    failed.forEach((s, i) => {
      lines.push('### ' + (i + 1) + '. ' + s.suite.concat(s.name).join(' › '), '')
      lines.push('```text', s.log.join('\n').trim(), '```', '')
    })
  }

  const groups = {}
  const order = []
  specs.forEach(s => {
    const key = s.suite[0] || '(无 describe)'
    if (!groups[key]) {
      groups[key] = { total: 0, passed: 0, failed: 0, skipped: 0, time: 0 }
      order.push(key)
    }
    const g = groups[key]
    g.total++
    g[s.status]++
    g.time += s.time || 0
  })
  lines.push('## 按顶层 describe 统计（' + order.length + '）', '')
  lines.push('| describe | 用例 | 通过 | 失败 | 跳过 | 耗时 (ms) |', '| --- | ---: | ---: | ---: | ---: | ---: |')
  order.forEach(key => {
    const g = groups[key]
    lines.push('| ' + key.replace(/\|/g, '\\|') + ' | ' + [g.total, g.passed, g.failed, g.skipped, g.time].join(' | ') + ' |')
  })
  lines.push('')

  const slow = specs.slice().sort((a, b) => (b.time || 0) - (a.time || 0)).slice(0, 10)
  lines.push('## 最慢的 10 个用例', '')
  lines.push('| 用例 | 耗时 (ms) |', '| --- | ---: |')
  slow.forEach(s => {
    lines.push('| ' + s.suite.concat(s.name).join(' › ').replace(/\|/g, '\\|') + ' | ' + s.time + ' |')
  })
  lines.push('', '每个用例的详细结果见同目录的 `unit-test-results.json`。', '')
  return lines.join('\n')
}

module.exports = function (config) {
  const options = Object.assign(base, {
    browsers: ['ChromeHeadless'],
    reporters: ['mocha', 'result-file'],
    singleRun: true,
    browserNoActivityTimeout: 300000,
    plugins: base.plugins.concat([
      'karma-chrome-launcher',
      { 'reporter:result-file': ['type', ResultFileReporter] }
    ])
  })

  // --coverage: same istanbul setup as karma.cover.config.js
  if (config.coverage) {
    options.reporters.push('coverage')
    options.plugins.push('karma-coverage')
    options.coverageReporter = {
      dir: COVERAGE_DIR,
      reporters: [
        { type: 'text-summary', subdir: '.' },
        { type: 'json-summary', subdir: '.', file: 'coverage-summary.json' },
        { type: 'json', subdir: '.', file: 'coverage-final.json' },
        { type: 'html', subdir: 'html' }
      ]
    }
    const include = (process.env.KARMA_COVERAGE_INCLUDE || '').split(',').filter(Boolean)
    options.webpack.module.rules[0].options = {
      plugins: [['istanbul', include.length ? { include } : {
        exclude: [
          'test/',
          'src/compiler/parser/html-parser.js',
          'src/core/instance/proxy.js',
          'src/sfc/deindent.js',
          'src/platforms/weex/'
        ]
      }]]
    }
  }

  config.set(options)
}
