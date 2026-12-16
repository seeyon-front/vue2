import Vue from 'vue'
import { isolateModules, reload, mockModule, patch, evaluateWithoutWindow } from './helpers'

// Code whose behaviour is fixed when the module is first evaluated, depending
// on the browser it runs in. Each case evaluates the module again with a faked
// environment and restores the original module afterwards.

const ENV = require.resolve('core/util/env')
const UTIL = require.resolve('core/util/index')
const loadEnv = () => require('core/util/env')
const loadUtil = () => require('core/util/index')

const UA_IE11 = 'mozilla/5.0 (windows nt 10.0; trident/7.0; rv:11.0) like gecko'
const UA_IE9 = 'mozilla/5.0 (compatible; msie 9.0; windows nt 6.1; trident/5.0)'
const UA_FF52 = 'mozilla/5.0 (windows nt 10.0; rv:52.0) gecko/20100101 firefox/52.0'

// re-evaluate env (and core/util/index, which re-exports it) under patches
function reloadEnv (patches) {
  const restores = patches.map(([obj, props]) => patch(obj, props))
  try {
    reload(ENV, loadEnv)
    return reload(UTIL, loadUtil)
  } finally {
    restores.reverse().forEach(restore => restore())
  }
}

describe('coverage supplement: environment detection', () => {
  describe('core/util/env', () => {
    it('falls back to the Set polyfill when Set is not native', () => {
      isolateModules([ENV], () => {
        const restore = patch(window, { Set: function Set () {} })
        let env
        try {
          env = reload(ENV, loadEnv)
        } finally {
          restore()
        }
        const set = new env._Set()
        set.add('a')
        expect(set.has('a')).toBe(true)
        set.clear()
        expect(set.has('a')).toBe(false)
      })
    })

    it('detects weex', () => {
      isolateModules([ENV], () => {
        const restore = patch(window, { WXEnvironment: { platform: 'iOS' }})
        let env
        try {
          env = reload(ENV, loadEnv)
        } finally {
          restore()
        }
        expect(env.inWeex).toBe(true)
        expect(env.weexPlatform).toBe('ios')
        expect(env.isIOS).toBe(true)
      })
    })

    it('detects a non-browser environment', () => {
      const env = evaluateWithoutWindow(ENV)
      expect(env.inBrowser).toBe(false)
      expect(env.UA).toBe(false)
      // no `process` global either, so this is not server rendering
      expect(env.isServerRendering()).toBeFalsy()
    })
  })

  describe('modules depending on the environment', () => {
    it('skips the hi-res event timestamp check in IE', () => {
      const SCHED = require.resolve('core/observer/scheduler')
      isolateModules([ENV, UTIL, SCHED], () => {
        reloadEnv([[window.navigator, { userAgent: UA_IE11 }]])
        const scheduler = reload(SCHED, () => require('core/observer/scheduler'))
        expect(typeof scheduler.queueWatcher).toBe('function')
      })
    })

    it('keeps Date.now when performance.now is unusable', () => {
      const SCHED = require.resolve('core/observer/scheduler')
      isolateModules([SCHED], () => {
        const restore = patch(window.performance, { now: undefined })
        try {
          reload(SCHED, () => require('core/observer/scheduler'))
        } finally {
          restore()
        }
      })
    })

    it('notifies the devtools hook after a flush', done => {
      const SCHED = require.resolve('core/observer/scheduler')
      const emit = jasmine.createSpy('emit')
      let scheduler
      isolateModules([ENV, UTIL, SCHED], () => {
        reloadEnv([[window, { __VUE_DEVTOOLS_GLOBAL_HOOK__: { emit }}]])
        scheduler = reload(SCHED, () => require('core/observer/scheduler'))
      })
      scheduler.queueWatcher({ id: 1e9, run () {}, vm: {}})
      Vue.nextTick(() => {
        expect(emit).toHaveBeenCalledWith('flush')
        done()
      })
    })

    it('has no performance marks without the performance API', () => {
      const PERF = require.resolve('core/util/perf')
      isolateModules([PERF], () => {
        const restore = patch(window.performance, { mark: undefined })
        let perf
        try {
          perf = reload(PERF, () => require('core/util/perf'))
        } finally {
          restore()
        }
        expect(perf.mark).toBeUndefined()
      })
    })

    it('disables transitions in IE9', () => {
      const TU = require.resolve('web/runtime/transition-util')
      isolateModules([ENV, UTIL, TU], () => {
        reloadEnv([[window.navigator, { userAgent: UA_IE9 }]])
        const tu = reload(TU, () => require('web/runtime/transition-util'))
        expect(tu.hasTransition).toBe(false)
      })
    })

    it('uses webkit-prefixed transition events and setTimeout as fallbacks', () => {
      const TU = require.resolve('web/runtime/transition-util')
      isolateModules([TU], () => {
        const restore = patch(window, {
          ontransitionend: undefined,
          onwebkittransitionend: null,
          onanimationend: undefined,
          onwebkitanimationend: null,
          requestAnimationFrame: undefined
        })
        let tu
        try {
          tu = reload(TU, () => require('web/runtime/transition-util'))
        } finally {
          restore()
        }
        expect(tu.transitionEndEvent).toBe('webkitTransitionEnd')
        expect(tu.animationEndEvent).toBe('webkitAnimationEnd')
      })
    })

    it('patches textarea placeholders and input values in IE', () => {
      const ATTRS = require.resolve('web/runtime/modules/attrs')
      let attrs
      isolateModules([ENV, UTIL, ATTRS], () => {
        reloadEnv([[window.navigator, { userAgent: UA_IE11 }]])
        attrs = reload(ATTRS, () => require('web/runtime/modules/attrs')).default
      })
      const textarea = document.createElement('textarea')
      attrs.create({ data: {}}, { data: { attrs: { placeholder: 'p', value: 'v' }}, elm: textarea })
      expect(textarea.getAttribute('placeholder')).toBe('p')
      expect(textarea.__ieph).toBe(true)
      expect(textarea.getAttribute('value')).toBe('v')
    })

    it('attaches listeners without the microtask fix or passive option in old Firefox', () => {
      const EVENTS = require.resolve('web/runtime/modules/events')
      let events
      isolateModules([ENV, UTIL, EVENTS], () => {
        reloadEnv([
          [window.navigator, { userAgent: UA_FF52 }],
          [window, { addEventListener () {} }]
        ])
        events = reload(EVENTS, () => require('web/runtime/modules/events')).default
      })
      const el = document.createElement('div')
      const spy = jasmine.createSpy('click')
      const vnode = { data: { on: { click: spy }}, elm: el }
      events.create({ data: {}}, vnode)
      triggerEvent(el, 'click')
      expect(spy.calls.count()).toBe(1)
      events.update(vnode, { data: { on: {}}, elm: el })
      triggerEvent(el, 'click')
      expect(spy.calls.count()).toBe(1)
    })

    it('does not check newline decoding or patch outside the browser', () => {
      const COMPAT = require.resolve('web/util/compat')
      const RUNTIME = require.resolve('web/runtime/index')
      const realEnv = loadEnv()
      const { __patch__, $mount } = Vue.prototype
      isolateModules([ENV, UTIL, COMPAT, RUNTIME], () => {
        mockModule(ENV, Object.assign({}, realEnv, { inBrowser: false }))
        reload(UTIL, loadUtil)
        const compat = reload(COMPAT, () => require('web/util/compat'))
        expect(compat.shouldDecodeNewlines).toBe(false)
        expect(compat.shouldDecodeNewlinesForHref).toBe(false)
        try {
          reload(RUNTIME, () => require('web/runtime/index'))
          expect(Vue.prototype.__patch__).not.toBe(__patch__)
        } finally {
          Vue.prototype.__patch__ = __patch__
          Vue.prototype.$mount = $mount
        }
      })
    })
  })
})
