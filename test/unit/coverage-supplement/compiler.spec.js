import { createCompilerCreator } from 'compiler/create-compiler'
import { detectErrors } from 'compiler/error-detector'
import { parse } from 'compiler/parser/index'
import { baseOptions } from 'web/compiler/options'
import { compile, compileToFunctions } from 'web/compiler/index'
import weexClass from 'weex/compiler/modules/class'
import weexStyle from 'weex/compiler/modules/style'

describe('coverage supplement: compiler', () => {
  describe('createCompilerCreator', () => {
    // a base compiler that only reports warnings, so every warn shape can be
    // produced on purpose
    const createCompiler = createCompilerCreator((template, options) => {
      options.warn('plain error')
      options.warn('a tip', undefined, true)
      options.warn('only end', { end: 3 })
      return { ast: undefined, render: '_c("div")', staticRenderFns: [] }
    })

    it('splits errors and tips without source ranges', () => {
      const res = createCompiler({}).compile('x')
      expect(res.errors).toEqual(['plain error', 'only end'])
      expect(res.tips).toEqual(['a tip'])
    })

    it('records ranges relative to the untrimmed template', () => {
      const res = createCompiler({}).compile('  x', { outputSourceRange: true })
      expect(res.errors).toEqual([{ msg: 'plain error' }, { msg: 'only end', end: 5 }])
      expect(res.tips).toEqual([{ msg: 'a tip' }])
    })

    it('merges modules and directives when the base options have none', () => {
      let finalOptions
      const create = createCompilerCreator((template, options) => {
        finalOptions = options
        return { ast: undefined, render: '', staticRenderFns: [] }
      })
      const mod = {}
      const dir = () => {}
      create({}).compile('x', { modules: [mod], directives: { dir }})
      expect(finalOptions.modules).toEqual([mod])
      expect(finalOptions.directives.dir).toBe(dir)
    })
  })

  describe('compileToFunctions', () => {
    it('reports errors without source ranges', () => {
      const warn = jasmine.createSpy('warn')
      compileToFunctions('<div>{{ a b }}</div>', { warn })
      expect(warn.calls.argsFor(0)[0]).toContain('Error compiling template:\n\n<div>{{ a b }}</div>\n\n- invalid expression')
    })

    it('reports tips without source ranges', () => {
      compileToFunctions('<div><my-comp v-for="i in 3"></my-comp></div>')
      expect('component lists rendered with v-for should have explicit keys').toHaveBeenTipped()
    })
  })

  describe('detectErrors', () => {
    it('accepts element nodes without children', () => {
      const warn = jasmine.createSpy('warn')
      detectErrors({ type: 1, attrsMap: { 'v-bind:a': 'a b' }, rawAttrsMap: {}}, warn)
      expect(warn.calls.argsFor(0)[0]).toContain('invalid expression')
    })

    it('checks a v-for that could not be parsed', () => {
      const { errors } = compile('<div><p v-for="item"></p></div>')
      expect(errors.join()).toContain('Invalid v-for expression: item')
    })
  })

  describe('compile', () => {
    it('can skip static optimization', () => {
      const { ast, staticRenderFns } = compile('<div><p>static</p></div>', { optimize: false })
      expect(ast.static).toBeUndefined()
      expect(staticRenderFns).toEqual([])
    })
  })

  describe('parse', () => {
    it('works without platform options', () => {
      const ast = parse('<div><foo></foo></div>', {})
      expect(ast.children[0].tag).toBe('foo')
    })

    it('keeps whitespace between elements with whitespace: "preserve"', () => {
      const ast = parse('<div><span>a</span>  \n <span>b</span></div>', extendOptions({ whitespace: 'preserve' }))
      expect(ast.children[1].text).toBe(' ')
    })

    it('treats slot="" as the default slot', () => {
      const ast = parse('<comp><div slot="">x</div></comp>', extendOptions({}))
      expect(ast.children[0].slotTarget).toBe('"default"')
    })

    it('warns on mixed slot syntaxes on <template>', () => {
      const { errors } = compile('<comp><template slot="a" v-slot:b>x</template></comp>')
      expect(errors.join()).toContain('Unexpected mixed usage of different slot syntaxes.')
    })

    it('warns on v-slot shorthand without a name', () => {
      const { errors } = compile('<comp><template #>x</template></comp>')
      expect(errors.join()).toContain('v-slot shorthand syntax requires a slot name.')
    })

    it('adds a single update listener for .sync on a lower-case prop', () => {
      const { render } = compile('<comp :foo.sync="bar"></comp>')
      expect(render).toContain('"update:foo"')
      expect(render.match(/update:/g).length).toBe(1)
    })
  })

  describe('web compiler directives', () => {
    it('ignores v-text and v-html without a value', () => {
      expect(compile('<div v-text></div>').render).not.toContain('textContent')
      expect(compile('<div v-html></div>').render).not.toContain('innerHTML')
    })

    it('uses the range token for v-model on input[type=range]', () => {
      expect(compile('<input type="range" v-model="x">').render).toContain('"__r"')
    })
  })
})

describe('coverage supplement: weex compiler modules', () => {
  // a minimal AST element with one static attribute
  function element (name, value) {
    return { attrsList: [{ name, value }], attrsMap: { [name]: value }, rawAttrsMap: {}}
  }

  it('transforms a static class without a warn option', () => {
    const el = element('class', 'a b')
    weexClass.transformNode(el, {})
    expect(el.staticClass).toBe('["a","b"]')
  })

  it('skips malformed and empty static style declarations', () => {
    const el = element('style', 'color; width: 10px')
    weexStyle.transformNode(el, {})
    expect(el.staticStyle).toBe('{width:"10px"}')
    const empty = element('style', ' ; ')
    weexStyle.transformNode(empty, {})
    expect(empty.staticStyle).toBeUndefined()
  })

  it('accepts a style object on a hand-built AST', () => {
    const el = element('style', { color: 'red' })
    weexStyle.transformNode(el, {})
    expect(el.staticStyle).toBe('{"color":"red"}')
  })
})

function extendOptions (options) {
  return Object.assign({}, baseOptions, options)
}
