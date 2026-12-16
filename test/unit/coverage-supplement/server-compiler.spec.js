import { ssrCompile } from 'web/server/compiler'
import { optimize } from 'server/optimizing-compiler/optimizer'
import { isSSRUnsafeAttr, escape } from 'web/server/util'

function render (template) {
  const { render, errors } = ssrCompile(template)
  expect(errors).toEqual([])
  return render
}

describe('coverage supplement: SSR optimizing compiler', () => {
  it('generates an empty root for an empty template', () => {
    expect(ssrCompile('').render).toBe('with(this){return _c("div")}')
  })

  it('optimizes without a root or platform options', () => {
    expect(() => optimize(undefined, {})).not.toThrow()
    const ast = { type: 1, tag: 'div', attrsMap: {}, children: [] }
    optimize(ast, {})
    // without isReservedTag every tag counts as a component
    expect(ast.ssrOptimizability).toBe(0)
  })

  it('stringifies elements around un-optimizable children', () => {
    const code = render(
      '<div>' +
        '<p v-for="i in list"><comp></comp></p>' +
        '<p v-if="a"><comp></comp></p><p v-else>else</p>' +
        '<section><comp></comp></section>' +
        '<section v-html="h"><comp></comp></section>' +
        '<template v-if="t"><comp></comp></template>' +
        '<template v-if="u" v-foo></template>' +
      '</div>'
    )
    // v-for / v-if elements that are not fully optimizable
    expect(code).toContain('_l((list),function(i){return _ssrNode("<p>","</p>",[_c(\'comp\')],1)})')
    // the v-else block is stringified on its own
    expect(code).toContain('_ssrNode(("<p>else</p>"))')
    // self optimizable with un-optimizable children
    expect(code).toContain('_ssrNode("<section>","</section>",[_c(\'comp\')],1)')
    // template that is not fully optimizable
    expect(code).toContain('(t)?[_c(\'comp\')]:_e()')
    expect(code).toContain('(u)?void 0:_e()')
  })

  it('generates elements whose only optimizable part is the condition', () => {
    // root with an un-optimizable v-else block and no children
    expect(render('<div v-if="a"></div><div v-else><comp></comp></div>'))
      .toBe('with(this){return (a)?_c(\'div\'):_c(\'div\',[_c(\'comp\')],1)}')
    // self-stringified element whose v-else block is not optimizable
    expect(render('<div><p v-if="a"></p><p v-else><comp></comp></p></div>'))
      .toContain('(a)?_ssrNode("<p>","</p>"):_ssrNode("<p>","</p>",[_c(\'comp\')],1)')
    // root with a custom directive and no children
    expect(render('<div v-foo></div>')).toContain('_c(\'div\',{directives:[{name:"foo",rawName:"v-foo"}]},[])')
  })

  it('stringifies attributes, v-text and textarea v-model', () => {
    const code = render(
      '<div><comp></comp>' +
        '<span contenteditable="yes" draggable="false" title="" disabled :class="c"></span>' +
        '<p v-text="t"></p>' +
        '<textarea v-model="m"></textarea>' +
      '</div>'
    )
    expect(code).toContain(' contenteditable=\\"true\\" draggable=\\"false\\" title disabled=\\"disabled\\"')
    expect(code).toContain('_ssrClass(null,c)')
    expect(code).toContain('_ssrEscape(_s(t))')
    expect(code).toContain('<textarea>"+_ssrEscape(_s(m))')
    expect(code).not.toContain('domProps')
  })

  it('exposes SSR attribute utilities', () => {
    expect(isSSRUnsafeAttr('on"click')).toBe(true)
    expect(isSSRUnsafeAttr('title')).toBe(false)
    expect(escape('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  })

  it('leaves characters without an HTML entity unchanged when escaping', () => {
    // escape() only matches the four mapped characters; a string whose replace()
    // hands every character to the replacer reaches the pass-through fallback
    class EveryChar extends String {
      replace (re, replacer) {
        return String.prototype.replace.call(this, /[\s\S]/g, replacer)
      }
    }
    expect(escape(new EveryChar('a<b>&"c'))).toBe('a&lt;b&gt;&amp;&quot;c')
  })
})
