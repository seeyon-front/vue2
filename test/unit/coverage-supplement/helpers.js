/**
 * Helpers for the coverage supplement specs.
 *
 * The specs in this folder were added to raise per-file unit test coverage
 * (see security-fix/SPEC.md, "覆盖率补充"). They exercise branches that the
 * regular suite does not reach:
 *
 * - production-only code: `process.env.NODE_ENV` is read from
 *   `window.__VUE_TEST_NODE_ENV__` at run time in the karma build
 *   (test/unit/karma.base.config.js), so a spec can switch to production
 *   behaviour and back;
 * - code that depends on the environment detected when a module is first
 *   evaluated (user agent, Set, requestAnimationFrame ...): the module is
 *   evaluated again with a temporarily faked environment.
 */

export function setNodeEnv (env) {
  if (env) {
    window.__VUE_TEST_NODE_ENV__ = env
  } else {
    delete window.__VUE_TEST_NODE_ENV__
  }
}

// run fn with process.env.NODE_ENV === 'production'
export function inProduction (fn) {
  setNodeEnv('production')
  try {
    return fn()
  } finally {
    setNodeEnv()
  }
}

// Temporarily replace properties of an object, returning a restore function.
// Properties that did not exist as own properties are deleted on restore.
export function patch (obj, props) {
  const saved = Object.keys(props).map(key => {
    const desc = Object.getOwnPropertyDescriptor(obj, key)
    Object.defineProperty(obj, key, {
      value: props[key],
      configurable: true,
      writable: true,
      enumerable: desc ? desc.enumerable : true
    })
    return [key, desc]
  })
  return function restore () {
    saved.forEach(([key, desc]) => {
      if (desc) {
        Object.defineProperty(obj, key, desc)
      } else {
        delete obj[key]
      }
    })
  }
}

// Run fn and afterwards put the listed modules back into webpack's module
// cache, so modules re-evaluated inside fn do not leak into other specs.
export function isolateModules (ids, fn) {
  const saved = ids.map(id => [id, require.cache[id]])
  try {
    return fn()
  } finally {
    saved.forEach(([id, mod]) => {
      if (mod) {
        require.cache[id] = mod
      } else {
        delete require.cache[id]
      }
    })
  }
}

// Evaluate a module again and return its fresh exports. `load` must be a
// function with a static require, e.g. () => require('core/util/env'), and
// `id` the matching require.resolve(...). Use inside isolateModules.
export function reload (id, load) {
  delete require.cache[id]
  return load()
}

// Replace a module in the cache with the given exports (inside isolateModules),
// so modules evaluated afterwards import the mock.
export function mockModule (id, exports) {
  require.cache[id] = { i: id, l: true, exports }
}

// Evaluate a module once more with `window` undefined inside it, to exercise
// the non-browser branches of code that tests `typeof window`. The result is
// not put into the module cache.
/* global __webpack_require__ */
export function evaluateWithoutWindow (id) {
  const factory = __webpack_require__.m[id]
  // eslint-disable-next-line no-new-func
  const fn = new Function('window', 'return ' + factory.toString())(undefined)
  const module = { i: id, l: false, exports: {} }
  fn.call(module.exports, module, module.exports, __webpack_require__)
  return module.exports
}
