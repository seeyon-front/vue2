/**
 * 把当前代码最近一次的测试结果按版本保留一份。
 *
 *   npm run test:archive -- <名称>
 *
 *   例：用例扩充前   npm run test:archive -- v2.6.16-baseline
 *       用例扩充后   npm run test:archive -- v2.6.16   （不写名称时默认 v<package.json 版本号>）
 *
 * 把 test-results/unit/ 与 test-results/coverage/（含 npm run test:changed:cover 生成的
 * coverage/changed/）复制到 test-results/<名称>/unit/、test-results/<名称>/coverage/，
 * 目标目录已存在时先删除。test-results/ 不入库。
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '../../..')
const RESULTS = path.join(ROOT, 'test-results')
const name = process.argv[2] || 'v' + require(path.join(ROOT, 'package.json')).version

if (!/^v\d+\.\d+\.\d+(-[\w.-]+)?$/.test(name)) {
  console.error('名称应为 v<版本号> 或 v<版本号>-<后缀>，例如 v2.6.16、v2.6.16-baseline：' + name)
  process.exit(2)
}

const dest = path.join(RESULTS, name)
const parts = ['unit', 'coverage'].filter(dir => fs.existsSync(path.join(RESULTS, dir)))
if (!parts.length) {
  console.error('test-results/unit 与 test-results/coverage 都不存在，先运行 npm run test:all:cover')
  process.exit(1)
}

fs.rmSync(dest, { recursive: true, force: true })
parts.forEach(dir => {
  fs.cpSync(path.join(RESULTS, dir), path.join(dest, dir), { recursive: true })
})
console.log('已复制 ' + parts.map(d => 'test-results/' + d + '/').join('、') + ' 到 test-results/' + name + '/')
