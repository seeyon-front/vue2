/* @flow */

import { parseFilters } from './filter-parser'

/**
 * CVE-2024-9506: find the next interpolation in linear time.
 *
 * Equivalent to the regexes used before, searched from `from`:
 *   default delimiters:  /\{\{((?:.|\r?\n)+?)\}\}/g
 *   custom delimiters:   new RegExp(open + '((?:.|\\n)+?)' + close, 'g')
 * which take O(n^2) time on text with many unclosed open delimiters (every
 * one of them was scanned to the end of the text).
 *
 * The content is one or more units: any character except a line terminator,
 * or "\n", or (default delimiters only) "\r\n". The close delimiter is checked
 * after every unit (lazy match). A scan that stops at the end of the text, or
 * at a character no unit can match, proves that every later open delimiter
 * whose content starts at or before that point fails as well, because it would
 * check the same positions ("\r\n" units only exist with the default "{{",
 * so content never starts inside one); each character is scanned at most once.
 *
 * Returns [start, end, contentStart, contentEnd] or null.
 */
function findInterpolation (
  text: string,
  from: number,
  open: string,
  close: string,
  crlf: boolean
): ?[number, number, number, number] {
  const length = text.length
  let failedUntil = -1
  let start = text.indexOf(open, from)
  while (start !== -1) {
    const contentStart = start + open.length
    if (contentStart > failedUntil) {
      let pos = contentStart
      for (;;) {
        if (pos > contentStart && text.slice(pos, pos + close.length) === close) {
          return [start, pos + close.length, contentStart, pos]
        }
        if (pos >= length) {
          return null
        }
        const c = text.charCodeAt(pos)
        if (c === 0x0A /* \n */) {
          pos++
        } else if (c === 0x0D /* \r */) {
          if (crlf && text.charCodeAt(pos + 1) === 0x0A) {
            pos += 2
          } else {
            failedUntil = pos
            break
          }
        } else if (c === 0x2028 || c === 0x2029) {
          failedUntil = pos
          break
        } else {
          pos++
        }
      }
    }
    // an empty open delimiter matches at every position; at the end of the
    // text the scan above returns null, so this never runs past the end
    start = text.indexOf(open, start + 1)
  }
  return null
}

type TextParseResult = {
  expression: string,
  tokens: Array<string | { '@binding': string }>
}

export function parseText (
  text: string,
  delimiters?: [string, string]
): TextParseResult | void {
  // weex recycle-list stores binding objects as attribute values; convert to
  // a string like RegExp#test / exec did ("[object Object]", no match)
  text = String(text)
  const open = delimiters ? delimiters[0] : '{{'
  const close = delimiters ? delimiters[1] : '}}'
  const crlf = !delimiters
  let match = findInterpolation(text, 0, open, close, crlf)
  if (!match) {
    return
  }
  const tokens = []
  const rawTokens = []
  let lastIndex = 0
  let index, tokenValue
  while (match) {
    index = match[0]
    // push text token
    if (index > lastIndex) {
      rawTokens.push(tokenValue = text.slice(lastIndex, index))
      tokens.push(JSON.stringify(tokenValue))
    }
    // tag token
    const exp = parseFilters(text.slice(match[2], match[3]).trim())
    tokens.push(`_s(${exp})`)
    rawTokens.push({ '@binding': exp })
    lastIndex = match[1]
    match = findInterpolation(text, lastIndex, open, close, crlf)
  }
  if (lastIndex < text.length) {
    rawTokens.push(tokenValue = text.slice(lastIndex))
    tokens.push(JSON.stringify(tokenValue))
  }
  return {
    expression: tokens.join('+'),
    tokens: rawTokens
  }
}
