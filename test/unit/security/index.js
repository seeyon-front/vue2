// 安全补丁测试入口：仅加载 test/helpers 与 test/unit/security 下的用例
require('es6-promise/auto')

const helpersContext = require.context('../../helpers', true)
helpersContext.keys().forEach(helpersContext)

const testsContext = require.context('./', true, /\.spec$/)
testsContext.keys().forEach(testsContext)
