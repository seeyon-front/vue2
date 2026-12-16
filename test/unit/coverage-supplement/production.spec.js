import Vue from 'vue'
import { compile, compileToFunctions } from 'web/compiler/index'
import { initGlobalAPI } from 'core/global-api/index'
import { stateMixin } from 'core/instance/state'
import { mergeOptions } from 'core/util/options'
import { handleError } from 'core/util/error'
import config from 'core/config'
import { noop } from 'shared/util'
import { setNodeEnv, isolateModules, reload } from './helpers'

// Branches that only run when process.env.NODE_ENV === 'production'.
// In production Vue skips its warnings, so every case here must stay silent.
describe('coverage supplement: production mode', () => {
  beforeEach(() => setNodeEnv('production'))
  afterEach(() => setNodeEnv())

  describe('compiler', () => {
    it('compiles invalid templates without warnings', () => {
      const templates = [
        '<div v-if="a"></div><div v-else></div>',
        '<div></div><div></div>',
        'text<div></div>',
        '<div><template :key="k"><p v-for="(x, i) in l" :key="i"></p></template></div>',
        '<div><p v-for="item"></p></div>',
        '<div><p v-else></p></div>',
        '<comp><template v-slot:a>x</template></comp>',
        '<comp v-slot="x">{{ x }}</comp>',
        '<comp><template #>x</template></comp>',
        '<div title="{{ x }}" style="color: red"></div>',
        '<div><input type="file" v-model="f"><div v-model="d"></div><input :value="v" v-model="m"></div>'
      ]
      templates.forEach(template => {
        const { errors, tips } = compile(template)
        expect(errors).toEqual([])
        expect(tips).toEqual([])
      })
    })

    it('compiles to functions without checking errors or tips', () => {
      const warn = jasmine.createSpy('warn')
      const res = compileToFunctions('<div>{{ a b }} production</div>', { warn })
      expect(typeof res.render).toBe('function')
      expect(warn).not.toHaveBeenCalled()
    })
  })

  describe('global API and instance', () => {
    it('installs the global API without the config setter', () => {
      function Fake () {}
      initGlobalAPI(Fake)
      expect(Object.getOwnPropertyDescriptor(Fake, 'config').set).toBeUndefined()
      expect(typeof Fake.extend).toBe('function')
    })

    it('defines read-only $data / $props without setters', () => {
      function Fake () {}
      stateMixin(Fake)
      expect(Object.getOwnPropertyDescriptor(Fake.prototype, '$data').set).toBeUndefined()
      expect(Object.getOwnPropertyDescriptor(Fake.prototype, '$props').set).toBeUndefined()
    })

    it('creates instances without dev-only checks', done => {
      const Child = {
        props: ['msg'],
        inject: ['missing'],
        template: '<span>{{ msg }}</span>'
      }
      const Fn = {
        functional: true,
        render: h => h('i', 'fn')
      }
      const vm = new Vue({
        data: { a: 1, msg: 'x', shared: 1 },
        computed: { shared () { return 2 } },
        methods: { m () {}, notAFunction: 1 },
        watch: { a () {} },
        template: '<div><child :msg="msg" title="t"></child><fn></fn></div>',
        components: { Child, Fn }
      }).$mount()
      vm.$on('fooBar', () => {})
      vm.$emit('foobar')
      expect(vm.$el.textContent).toBe('xfn')
      vm.msg = 'y'
      waitForUpdate(() => {
        expect(vm.$el.textContent).toBe('yfn')
      }).then(done)
    })

    it('mounts without template or render function silently', () => {
      const vm = new Vue({}).$mount()
      expect(vm.$el.nodeType).toBe(8)
      const vm2 = new Vue({ template: 123 }).$mount()
      expect(vm2.$el).toBeUndefined()
    })

    it('does not warn for an invalid component definition', () => {
      const vm = new Vue({ render: h => h('div', [h(42)]) }).$mount()
      expect(vm.$el.childNodes.length).toBe(1)
    })

    it('merges options without validation', () => {
      const res = mergeOptions({ watch: { a () {} }}, {
        props: [1, 'b'],
        inject: 1,
        watch: { b () {} },
        components: { slot: {}}
      })
      expect(Object.keys(res.props)).toEqual(['b'])
      expect(Object.keys(res.watch)).toEqual(['a', 'b'])
      expect(mergeOptions({}, { props: 1 }).props).toEqual({})
    })

    it('logs errors without the Vue warning', () => {
      handleError(new Error('prod error'), undefined, 'test')
      expect('Error: prod error').toHaveBeenWarned()
      expect('Error in test').not.toHaveBeenWarned()
    })

    it('renders unkeyed transition-group children without warning', () => {
      const vm = new Vue({
        template: '<transition-group><div>a</div></transition-group>'
      }).$mount()
      expect(vm.$el.tagName).toBe('SPAN')
    })
  })

  describe('async components', () => {
    it('rejects on timeout without a reason', done => {
      const vm = new Vue({
        template: '<div><comp></comp></div>',
        components: {
          comp: () => ({
            component: new Promise(() => {}),
            error: { render: h => h('p', 'error') },
            timeout: 1
          })
        }
      }).$mount()
      setTimeout(() => {
        waitForUpdate(() => {
          expect(vm.$el.textContent).toBe('error')
        }).then(done)
      }, 20)
    })
  })

  describe('module-level setup', () => {
    it('skips dev-only setup when modules load in production', () => {
      const DEBUG = require.resolve('core/util/debug')
      const PERF = require.resolve('core/util/perf')
      const OPTIONS = require.resolve('core/util/options')
      isolateModules([DEBUG, PERF, OPTIONS], () => {
        const debug = reload(DEBUG, () => require('core/util/debug'))
        expect(debug.warn).toBe(noop)
        expect(debug.generateComponentTrace).toBe(noop)
        const perf = reload(PERF, () => require('core/util/perf'))
        expect(perf.mark).toBeUndefined()
        // options.js writes its merge strategies into the shared
        // config.optionMergeStrategies: put the original ones back
        const strats = config.optionMergeStrategies
        const saved = Object.assign({}, strats)
        try {
          const options = reload(OPTIONS, () => require('core/util/options'))
          expect(typeof options.mergeOptions).toBe('function')
        } finally {
          Object.keys(strats).forEach(key => delete strats[key])
          Object.assign(strats, saved)
        }
      })
    })
  })
})

