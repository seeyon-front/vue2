import Vue from 'vue'
import domProps from 'web/runtime/modules/dom-props'
import attrsModule from 'web/runtime/modules/attrs'
import {
  addTransitionClass,
  whenTransitionEnds,
  getTransitionInfo
} from 'web/runtime/transition-util'
import { mustUseProp, getXlinkProp } from 'web/util/attrs'
import { patch } from './helpers'

describe('coverage supplement: web runtime', () => {
  describe('modules', () => {
    it('sets innerHTML of SVG elements through a container when innerHTML is missing', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const restore = patch(svg, { innerHTML: undefined })
      try {
        domProps.create({ data: {}}, { data: { domProps: { innerHTML: '<circle></circle>' }}, elm: svg })
        expect(svg.firstChild.tagName).toBe('circle')
        domProps.update(
          { data: { domProps: { innerHTML: '<circle></circle>' }}, elm: svg },
          { data: { domProps: { innerHTML: '<rect></rect>' }}, elm: svg }
        )
        expect(svg.childNodes.length).toBe(1)
        expect(svg.firstChild.tagName).toBe('rect')
      } finally {
        restore()
      }
    })

    it('sets allowfullscreen="true" on <embed>', () => {
      const embed = document.createElement('embed')
      attrsModule.create({ data: {}}, { data: { attrs: { allowfullscreen: true }}, elm: embed })
      expect(embed.getAttribute('allowfullscreen')).toBe('true')
    })

    it('ignores events fired before a listener attached during a flush', done => {
      const spy = jasmine.createSpy('go')
      const vm = new Vue({
        data: { show: false },
        template: '<div><button v-if="show" @click="go"></button></div>',
        methods: { go: spy }
      }).$mount()
      vm.show = true
      waitForUpdate(() => {
        const button = vm.$el.firstChild
        const wrapper = vm._vnode.children[0].data.on.click._wrapper
        wrapper.call(button, { target: vm.$el, currentTarget: button, timeStamp: 1 })
        expect(spy).not.toHaveBeenCalled()
      }).then(done)
    })
  })

  describe('v-show', () => {
    it('restores display "" when the element starts hidden and the directive is destroyed', done => {
      const vm = new Vue({
        data: { ok: true },
        template: '<div><p v-if="ok" v-show="true" style="display: none">x</p></div>'
      }).$mount()
      const p = vm.$el.firstChild
      expect(p.__vOriginalDisplay).toBe('')
      vm.ok = false
      waitForUpdate(() => {
        expect(p.style.display).toBe('')
      }).then(done)
    })
  })

  describe('transition util', () => {
    let el
    beforeEach(() => {
      el = document.createElement('div')
      el.style.transition = 'opacity 0.05s, color 0.05s'
      el.appendChild(document.createElement('span'))
      document.body.appendChild(el)
    })
    afterEach(() => {
      document.body.removeChild(el)
    })

    it('adds a transition class once', () => {
      addTransitionClass(el, 'a')
      addTransitionClass(el, 'a')
      expect(el._transitionClasses).toEqual(['a'])
    })

    it('waits for every transitioned property of the element itself', () => {
      const cb = jasmine.createSpy('cb')
      whenTransitionEnds(el, 'transition', cb)
      const fire = target => target.dispatchEvent(new Event('transitionend', { bubbles: true }))
      fire(el.firstChild)
      fire(el)
      expect(cb).not.toHaveBeenCalled()
      fire(el)
      expect(cb).toHaveBeenCalled()
    })

    it('reports no animation when none is set', () => {
      expect(getTransitionInfo(el, 'animation').type).toBeUndefined()
    })
  })

  describe('transition-group', () => {
    it('renders without children, drops text children and keys vnodes without data', () => {
      const keyed = new Vue().$createElement('div')
      keyed.key = 'k'
      keyed.data = undefined
      const vm = new Vue({
        render: h => h('div', [
          h('transition-group'),
          h('transition-group', ['text']),
          h('transition-group', [keyed])
        ])
      }).$mount()
      expect(vm.$el.innerHTML).toBe('<span></span><span></span><span><div></div></span>')
    })

    it('names unkeyed component children in the warning', () => {
      const Named = { name: 'named', render: h => h('div') }
      const Anonymous = { render: h => h('div') }
      new Vue({
        components: { Registered: Anonymous },
        render (h) {
          return h('transition-group', [h(Named), h('registered'), h(Vue.extend({ render: h => h('div') }))])
        }
      }).$mount()
      expect('<transition-group> children must be keyed: <named>').toHaveBeenWarned()
      expect('<transition-group> children must be keyed: <registered>').toHaveBeenWarned()
      expect('<transition-group> children must be keyed: <>').toHaveBeenWarned()
    })

    it('ignores unrelated transitionend events while moving', done => {
      const style = document.createElement('style')
      style.textContent = '.cs-move { transition: transform 50ms ease }'
      document.head.appendChild(style)
      const el = document.createElement('div')
      document.body.appendChild(el)
      const vm = new Vue({
        data: { items: ['a', 'b', 'c'] },
        template: '<div><transition-group name="cs"><div v-for="i in items" :key="i">{{ i }}</div></transition-group></div>'
      }).$mount(el)
      vm.items = ['c', 'b', 'a']
      waitForUpdate(() => {
        const moving = [].filter.call(vm.$el.firstChild.children, c => c._moveCb)
        expect(moving.length).toBeGreaterThan(0)
        const child = moving[0]
        child._moveCb({ target: document.body })
        expect(child._moveCb).toBeTruthy()
        child._moveCb({ target: child, propertyName: 'opacity' })
        expect(child._moveCb).toBeTruthy()
        child._moveCb({ target: child, propertyName: 'transform' })
        expect(child._moveCb).toBe(null)
      }).then(() => {
        vm.$destroy()
        document.body.removeChild(vm.$el)
        document.head.removeChild(style)
      }).then(done)
    })
  })

  describe('compiler entry', () => {
    it('reads the template from a detached copy when outerHTML is missing', () => {
      const el = document.createElement('div')
      el.innerHTML = '{{ msg }}'
      const restore = patch(el, { outerHTML: '' })
      try {
        const vm = new Vue({ el, data: { msg: 'outer' }})
        expect(vm.$el.textContent).toBe('outer')
      } finally {
        restore()
      }
    })
  })

  describe('web util', () => {
    it('covers attribute helpers', () => {
      expect(mustUseProp('option', undefined, 'selected')).toBe(true)
      expect(mustUseProp('input', 'button', 'value')).toBe(false)
      expect(getXlinkProp('href')).toBe('')
    })
  })
})
