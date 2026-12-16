/* @flow */

import { extendOptions, getOption, isObjectPrototypeKey } from 'shared/util'
import { detectErrors } from './error-detector'
import { createCompileToFunctionFn } from './to-function'

export function createCompilerCreator (baseCompile: Function): Function {
  return function createCompiler (baseOptions: CompilerOptions) {
    // CVE-2024-6783: options that are not set must read as undefined, never
    // fall back to a polluted Object.prototype (e.g. `delimiters` turns
    // static text into expressions, the SSR `scopeId` is written into the
    // HTML as-is). So the prototype chain of finalOptions ends at a
    // prototype-less copy of baseOptions, and neither copy takes a value
    // that comes from Object.prototype. The copy is made once per compiler:
    // a new prototype for every compile would be slow.
    const safeBaseOptions: CompilerOptions = extendOptions(Object.create(null), baseOptions)

    function compile (
      template: string,
      options?: CompilerOptions
    ): CompiledResult {
      const finalOptions = Object.create(safeBaseOptions)
      const errors = []
      const tips = []

      let warn = (msg, range, tip) => {
        (tip ? tips : errors).push(msg)
      }

      if (options) {
        if (process.env.NODE_ENV !== 'production' && getOption(options, 'outputSourceRange')) {
          // $flow-disable-line
          const leadingSpaceLength = template.match(/^\s*/)[0].length

          warn = (msg, range, tip) => {
            const data: WarningMessage = { msg }
            if (range) {
              if (range.start != null) {
                data.start = range.start + leadingSpaceLength
              }
              if (range.end != null) {
                data.end = range.end + leadingSpaceLength
              }
            }
            (tip ? tips : errors).push(data)
          }
        }
        // merge custom modules
        const modules = getOption(options, 'modules')
        if (modules) {
          finalOptions.modules =
            (safeBaseOptions.modules || []).concat(modules)
        }
        // merge custom directives
        const directives = getOption(options, 'directives')
        if (directives) {
          finalOptions.directives = extendOptions(
            Object.create(safeBaseOptions.directives || null),
            directives
          )
        }
        // copy other options
        for (const key in options) {
          if (key !== 'modules' && key !== 'directives' && !isObjectPrototypeKey(options, key)) {
            finalOptions[key] = options[key]
          }
        }
      }

      finalOptions.warn = warn

      const compiled = baseCompile(template.trim(), finalOptions)
      if (process.env.NODE_ENV !== 'production') {
        detectErrors(compiled.ast, warn)
      }
      compiled.errors = errors
      compiled.tips = tips
      return compiled
    }

    return {
      compile,
      compileToFunctions: createCompileToFunctionFn(compile)
    }
  }
}
