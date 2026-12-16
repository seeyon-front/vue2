import Vue from 'vue'
import { deactivateChildComponent } from 'core/instance/lifecycle'
import { resolveInject } from 'core/instance/inject'
import { initState } from 'core/instance/state'
import { prependModifier } from 'core/instance/render-helpers/bind-dynamic-keys'
import { bindObjectListeners } from 'core/instance/render-helpers/bind-object-listeners'
import { resolveScopedSlots } from 'core/instance/render-helpers/resolve-scoped-slots'
import { tip, formatComponentName } from 'core/util/debug'
import { handleError } from 'core/util/error'
import { nextTick } from 'core/util/next-tick'
import { mergeOptions } from 'core/util/options'
import { createFunctionalComponent } from 'core/vdom/create-functional-component'
import { registerRef } from 'core/vdom/modules/ref'
import { toArray, toObject } from 'shared/util'
import { patch } from './helpers'

describe('coverage supplement: core', () => {
  describe('global API', () => {
    it('ignores plugins that are neither functions nor have install', () => {
      const plugin = {}
      expect(Vue.use(plugin)).toBe(Vue)
    })

    it('exposes $ssrContext on instances', () => {
      expect(new Vue({}).$ssrContext).toBeUndefined()
    })
  })

  describe('events', () => {
    it('keeps a .once component listener whose handler returns null', done => {
      const spy = jasmine.createSpy().and.returnValue(null)
      const vm = new Vue({
        template: '<child @foo.once="onFoo"></child>',
        methods: { onFoo: spy },
        components: { child: { render: h => h('div') }}
      }).$mount()
      const child = vm.$children[0]
      child.$emit('foo')
      child.$emit('foo')
      expect(spy.calls.count()).toBe(2)
      done()
    })

    it('copies the handler list when several handlers are registered', () => {
      const vm = new Vue({})
      const calls = []
      vm.$on('x', function a () { calls.push('a'); vm.$off('x', a) })
      vm.$on('x', () => calls.push('b'))
      vm.$emit('x')
      expect(calls).toEqual(['a', 'b'])
    })
  })

  describe('inject', () => {
    it('skips __ob__ and calls factory defaults', () => {
      const vm = new Vue({})
      const inject = Object.create(null)
      inject.__ob__ = { from: '__ob__' }
      inject.foo = { from: 'foo', default: () => 'factory' }
      const res = resolveInject(inject, vm)
      expect(res.foo).toBe('factory')
      expect('__ob__' in res).toBe(false)
    })
  })

  describe('lifecycle', () => {
    it('ignores $forceUpdate before mount', () => {
      expect(() => new Vue({}).$forceUpdate()).not.toThrow()
    })

    it('destroys an instance with frozen data', () => {
      const vm = new Vue({ data: Object.freeze({ a: 1 }) })
      vm.$destroy()
      expect(vm._isDestroyed).toBe(true)
    })

    it('warns when a #id template cannot be found', () => {
      new Vue({ template: '#coverage-supplement-missing' }).$mount()
      expect('Cannot find element: #coverage-supplement-missing').toHaveBeenWarned()
      expect('Template element not found or is empty: #coverage-supplement-missing').toHaveBeenWarned()
      expect('Failed to mount component: template or render function not defined.').toHaveBeenWarned()
    })

    it('deactivates a child only once', () => {
      const deactivated = jasmine.createSpy('deactivated')
      const vm = new Vue({ deactivated })
      deactivateChildComponent(vm)
      deactivateChildComponent(vm)
      expect(deactivated.calls.count()).toBe(1)
    })

    it('measures performance when config.performance is on', () => {
      const restore = Vue.config.performance
      Vue.config.performance = true
      try {
        const vm = new Vue({ template: '<div>perf</div>' }).$mount()
        expect(vm.$el.textContent).toBe('perf')
      } finally {
        Vue.config.performance = restore
      }
    })
  })

  describe('state', () => {
    it('accepts plain object data when options are not merged', () => {
      const vm = Object.create(Vue.prototype)
      vm.$options = { data: { a: 1 }}
      initState(vm)
      expect(vm.a).toBe(1)
    })

    it('returns undefined for computed getters without a watcher', () => {
      const Ctor = Vue.extend({ computed: { foo: () => 1 }})
      expect(Ctor.prototype.foo).toBeUndefined()
    })
  })

  describe('render helpers', () => {
    it('handles empty or unusual input', () => {
      expect(prependModifier(1, '~')).toBe(1)
      const data = {}
      expect(bindObjectListeners(data, undefined)).toBe(data)
      expect(resolveScopedSlots([null, [{ key: 'a', fn: () => {} }]]).a).toBeDefined()
      const vm = new Vue({})
      const tree = vm._o([null, 'text', vm._v('x')], 0, 'k')
      expect(tree[2].isOnce).toBe(true)
    })
  })

  describe('util', () => {
    it('does not print tips in silent mode', () => {
      Vue.config.silent = true
      try {
        tip('silent tip')
      } finally {
        Vue.config.silent = false
      }
      expect('silent tip').not.toHaveBeenTipped()
    })

    it('formats the name of a component constructor', () => {
      expect(formatComponentName(Vue.extend({ name: 'FooBar' }))).toBe('<FooBar>')
    })

    it('does not log twice when errorHandler rethrows the error', () => {
      const err = new Error('rethrown')
      Vue.config.errorHandler = e => { throw e }
      try {
        handleError(err, undefined, 'test')
      } finally {
        Vue.config.errorHandler = null
      }
      expect('Error in test: "Error: rethrown"').toHaveBeenWarned()
      expect('Error: rethrown').toHaveBeenWarned()
      expect(console.error.calls.count()).toBe(2)
    })

    it('runs nextTick without callback when Promise is unavailable', done => {
      const restore = patch(window, { Promise: undefined })
      let res
      try {
        res = nextTick()
      } finally {
        restore()
      }
      expect(res).toBeUndefined()
      nextTick(done)
    })

    it('merges options edge cases', () => {
      expect(mergeOptions({ created: undefined }, {}).created).toBeUndefined()
      const fn = () => {}
      expect(mergeOptions({ watch: { b: fn }}, { watch: { a: [fn] }}).watch.a).toEqual([fn])
      const vm = new Vue({
        mixins: [{ data: () => Vue.observable({ a: 1 }) }],
        data: () => ({ b: 2 })
      })
      expect(vm.a).toBe(1)
      expect(vm.b).toBe(2)
    })

    it('handles shared util defaults', () => {
      expect(toArray([1, 2])).toEqual([1, 2])
      expect(toObject([null, { a: 1 }])).toEqual({ a: 1 })
    })
  })

  describe('vdom', () => {
    it('does not destroy a component instance twice', done => {
      const vm = new Vue({
        data: { show: true },
        template: '<div><child v-if="show"></child></div>',
        components: { child: { render: h => h('span') }}
      }).$mount()
      vm.$children[0].$destroy()
      vm.show = false
      waitForUpdate(() => {
        expect(vm.$el.innerHTML).toBe('<!---->')
      }).then(done)
    })

    it('merges a v-model callback into an existing listener array', () => {
      const f1 = () => {}
      const f2 = () => {}
      const callback = () => {}
      const Comp = { render: h => h('div') }
      const vm = new Vue({
        render: h => h(Comp, {
          model: { value: 1, callback, expression: 'x' },
          on: { input: [f1, f2] }
        })
      }).$mount()
      expect(vm._vnode.componentOptions.listeners.input.fns).toEqual([callback, f1, f2])
    })

    it('covers functional render context edge cases', () => {
      const Multi = { functional: true, render: h => [h('a'), h('b')] }
      const vm = new Vue({
        render: h => h('div', [h({
          functional: true,
          _scopeId: 'data-v-1',
          render (h, ctx) {
            expect(ctx.slots()).toBe(ctx.slots())
            return h('p', [ctx._c(Multi)])
          }
        })])
      }).$mount()
      expect(vm.$el.innerHTML).toBe('<p data-v-1=""><a></a><b></b></p>')

      const Ctor = Vue.extend({
        functional: true,
        props: { a: { default: 'default' }},
        render: (h, ctx) => h('i', ctx.props.a)
      })
      const vnode = createFunctionalComponent(Ctor, undefined, {}, vm, undefined)
      expect(vnode.children[0].text).toBe('default')
    })

    it('extracts props from a constructor without a tag', () => {
      const Ctor = Vue.extend({ props: ['fooBar', 'baz'], render: h => h('div') })
      const vm = new Vue({
        render: h => h(Ctor, { attrs: { foobar: 1 }, props: { baz: 2 }})
      }).$mount()
      expect(vm.$children[0].baz).toBe(2)
      expect('Prop "foobar" is passed to component <Anonymous>').toHaveBeenTipped()
    })

    it('does not add a ref in v-for twice', () => {
      const vm = new Vue({})
      const vnode = { data: { ref: 'r', refInFor: true }, context: vm, elm: document.createElement('div') }
      registerRef(vnode)
      registerRef(vnode)
      expect(vm.$refs.r.length).toBe(1)
    })
  })

  describe('scheduler', () => {
    it('names the user watcher in an infinite update loop', done => {
      const vm = new Vue({ data: { a: 0 }, watch: { a () { this.a++ } }})
      vm.a = 1
      waitForUpdate(() => {
        expect('You may have an infinite update loop in watcher with expression "a"').toHaveBeenWarned()
      }).then(done)
    })
  })

  describe('async components', () => {
    const later = fn => setTimeout(fn, 20)

    it('accepts a resolved constructor', done => {
      const Ctor = Vue.extend({ render: h => h('b', 'ctor') })
      const vm = new Vue({
        template: '<div><comp></comp></div>',
        components: { comp: resolve => setTimeout(() => resolve(Ctor)) }
      }).$mount()
      later(() => {
        expect(vm.$el.textContent).toBe('ctor')
        done()
      })
    })

    it('re-renders every owner waiting for the same factory', done => {
      let resolve
      const Comp = {
        components: { comp: r => { resolve = r } },
        template: '<div><comp></comp></div>'
      }
      const vm = new Vue({
        template: '<div><a-c></a-c><b-c></b-c></div>',
        components: { aC: Comp, bC: Comp }
      }).$mount()
      resolve({ render: h => h('i', 'ok') })
      waitForUpdate(() => {
        expect(vm.$el.textContent).toBe('okok')
      }).then(done)
    })

    it('forgets an owner destroyed before resolution', () => {
      let resolve
      const vm = new Vue({
        template: '<div><comp></comp></div>',
        components: { comp: r => { resolve = r } }
      }).$mount()
      vm.$destroy()
      expect(() => resolve({ render: h => h('i') })).not.toThrow()
    })

    it('handles synchronous resolution with pending loading and timeout', done => {
      const vm = new Vue({
        template: '<div><sync-promise></sync-promise><sync-object></sync-object><plain></plain></div>',
        components: {
          syncPromise: resolve => {
            resolve({ render: h => h('i', 'a') })
            return Promise.resolve({ render: h => h('i', 'never') })
          },
          syncObject: resolve => {
            resolve({ render: h => h('i', 'b') })
            return {
              component: new Promise(() => {}),
              loading: { render: h => h('i', 'loading') },
              delay: 1,
              timeout: 5
            }
          },
          plain: () => ({})
        }
      }).$mount()
      expect(vm.$el.textContent).toBe('ab')
      later(() => {
        expect(vm.$el.textContent).toBe('ab')
        done()
      })
    })

    it('uses the default loading delay', done => {
      const vm = new Vue({
        template: '<div><comp></comp></div>',
        components: {
          comp: () => ({
            component: new Promise(resolve => setTimeout(() => resolve({ render: h => h('i', 'late') }), 5)),
            loading: { render: h => h('i', 'loading') }
          })
        }
      }).$mount()
      later(() => {
        expect(vm.$el.textContent).toBe('late')
        done()
      })
    })
  })
})
