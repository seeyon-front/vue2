/**
 * 安全补丁（CVE-2024-6783 / CVE-2024-9506）专用 karma 配置
 *
 * 运行（Node >= 17 需开启 legacy openssl，webpack4 依赖 md4）：
 *   PowerShell: $env:NODE_OPTIONS="--openssl-legacy-provider"; npx karma start test/unit/security/karma.security.config.js
 *   bash:       NODE_OPTIONS=--openssl-legacy-provider npx karma start test/unit/security/karma.security.config.js
 *
 * 浏览器：优先使用环境变量 CHROME_BIN，其次使用 puppeteer 自带 Chromium，
 * 最后回退到 Windows 默认 Chrome 安装路径。
 */
const path = require('path')
const base = require('../karma.base.config.js')

if (!process.env.CHROME_BIN) {
  try {
    process.env.CHROME_BIN = require('puppeteer').executablePath()
    require('fs').accessSync(process.env.CHROME_BIN)
  } catch (e) {
    process.env.CHROME_BIN = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  }
}

module.exports = function (config) {
  config.set(Object.assign(base, {
    basePath: __dirname,
    files: ['./index.js'],
    preprocessors: { './index.js': ['webpack', 'sourcemap'] },
    browsers: ['ChromeHeadless'],
    reporters: ['mocha'],
    singleRun: true,
    // ReDoS 用例在修复前会长时间占满 CPU，放宽超时避免浏览器被判定断开
    browserNoActivityTimeout: 600000,
    browserDisconnectTimeout: 600000,
    browserDisconnectTolerance: 0,
    pingTimeout: 600000,
    plugins: base.plugins.concat(['karma-chrome-launcher', 'karma-mocha-reporter'])
  }))
}
