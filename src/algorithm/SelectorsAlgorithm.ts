import { SyntaxError } from "../dom/DOMException"
import { Element, Node } from "../dom/interfaces"
import { namespace as infraNamespace, string as infraString } from "@oozcitak/infra"
import { Guard } from "../util"
import { tree_getDescendantElements } from "./TreeAlgorithm"
import { element_getAnAttributeValue } from "./ElementAlgorithm"

/**
 * A selector matcher: returns whether an element matches, given the scoping
 * root (the node `:scope` refers to).
 */
type Matcher = (e: Element, scope: Node | null) => boolean

/**
 * A parsed selector list.
 *
 * Supported: type, universal and namespace-prefixed type selectors (`*|E` and
 * `|E`; there are no declared namespace prefixes), `#id`, `.class`, all
 * attribute selectors with the `i` and `s` flags, the four combinators,
 * `:not()`, `:is()`, `:where()`, `:has()`, the structural pseudo-classes
 * (including `of S`), `:root`, `:empty`, `:scope`, `:lang()`, `:defined`,
 * `:link` and `:any-link`. Pseudo-elements and the user action, `:target`,
 * `:visited` and `:host` pseudo-classes are valid but never match.
 *
 * shortcut: HTML form state pseudo-classes (`:enabled`, `:disabled`,
 * `:checked`, ...) are not supported and throw a SyntaxError; implement them
 * when HTML form elements are.
 */
export type SelectorList = Matcher[]

// ---------------------------------------------------------------------------
// Tokenizer (CSS Syntax Module Level 3, section 4)
// ---------------------------------------------------------------------------

type TokenType = "ident" | "function" | "at-keyword" | "hash" | "string" |
  "bad-string" | "number" | "percentage" | "dimension" | "whitespace" |
  "delim" | ":" | ";" | "," | "[" | "]" | "(" | ")" | "{" | "}" | "cdo" | "cdc"

interface Token {
  type: TokenType
  /** name, string value or delimiter code point */
  value: string
  /** for a hash token: whether it would start an identifier */
  isId?: boolean
  /** source range */
  start: number
  end: number
}

/** Thrown while parsing an invalid selector. */
class InvalidSelector extends Error { }

const fail = (): never => { throw new InvalidSelector() }

const isDigit = (c: string): boolean => c >= "0" && c <= "9"
const isHex = (c: string): boolean => isDigit(c) || (c >= "a" && c <= "f") || (c >= "A" && c <= "F")
const isNameStart = (c: string): boolean => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") ||
  c === "_" || (c !== "" && c.charCodeAt(0) >= 0x80)
const isName = (c: string): boolean => isNameStart(c) || isDigit(c) || c === "-"
const isWhitespace = (c: string): boolean => c === " " || c === "\t" || c === "\n"

/**
 * Preprocesses the input stream: normalizes newlines and replaces NULL and
 * surrogate code points.
 *
 * @param input - the string
 */
function preprocess(input: string): string {
  return input.replace(/\r\n|\r|\f/g, "\n").replace(/\0/g, "\uFFFD")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "\uFFFD")
}

/**
 * Splits a preprocessed string into CSS tokens. Comments are dropped.
 *
 * @param s - the preprocessed string
 */
function tokenize(s: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const at = (k: number): string => k < s.length ? s[k] : ""
  const validEscape = (k: number): boolean => at(k) === "\\" && at(k + 1) !== "\n"
  const wouldStartIdent = (k: number): boolean => {
    if (at(k) === "-") return isNameStart(at(k + 1)) || at(k + 1) === "-" || validEscape(k + 1)
    return isNameStart(at(k)) || validEscape(k)
  }
  const startsNumber = (k: number): boolean => {
    if (at(k) === "+" || at(k) === "-") {
      return isDigit(at(k + 1)) || (at(k + 1) === "." && isDigit(at(k + 2)))
    }
    if (at(k) === ".") return isDigit(at(k + 1))
    return isDigit(at(k))
  }
  // consumes an escape; i is after the backslash
  const consumeEscape = (): string => {
    if (i >= s.length) return "\uFFFD"
    if (isHex(s[i])) {
      let hex = ""
      while (hex.length < 6 && isHex(at(i))) hex += s[i++]
      if (isWhitespace(at(i))) i++
      const cp = parseInt(hex, 16)
      return (cp === 0 || (cp >= 0xD800 && cp <= 0xDFFF) || cp > 0x10FFFF) ?
        "\uFFFD" : String.fromCodePoint(cp)
    }
    return s[i++]
  }
  const consumeName = (): string => {
    let name = ""
    for (; ;) {
      if (isName(at(i))) {
        name += s[i++]
      } else if (validEscape(i)) {
        i++
        name += consumeEscape()
      } else {
        return name
      }
    }
  }
  const consumeNumber = (): void => {
    if (at(i) === "+" || at(i) === "-") i++
    while (isDigit(at(i))) i++
    if (at(i) === "." && isDigit(at(i + 1))) {
      i++
      while (isDigit(at(i))) i++
    }
    if ((at(i) === "e" || at(i) === "E") &&
      (isDigit(at(i + 1)) || ((at(i + 1) === "+" || at(i + 1) === "-") && isDigit(at(i + 2))))) {
      i += 2
      while (isDigit(at(i))) i++
    }
  }

  while (i < s.length) {
    const start = i
    const c = s[i]
    const push = (type: TokenType, value: string = "", extra: Partial<Token> = {}): void => {
      tokens.push({ type, value, start, end: i, ...extra })
    }
    if (c === "/" && at(i + 1) === "*") {
      const close = s.indexOf("*/", i + 2)
      i = close === -1 ? s.length : close + 2
    } else if (isWhitespace(c)) {
      while (isWhitespace(at(i))) i++
      push("whitespace")
    } else if (c === "\"" || c === "'") {
      i++
      let value = ""
      let bad = false
      for (; ;) {
        const d = at(i)
        if (d === "" || d === c) {
          if (d === c) i++
          break
        } else if (d === "\n") {
          bad = true
          break
        } else if (d === "\\") {
          if (at(i + 1) === "") {
            i++
          } else if (at(i + 1) === "\n") {
            i += 2
          } else {
            i++
            value += consumeEscape()
          }
        } else {
          value += d
          i++
        }
      }
      push(bad ? "bad-string" : "string", value)
    } else if (c === "#") {
      if (isName(at(i + 1)) || validEscape(i + 1)) {
        const isId = wouldStartIdent(i + 1)
        i++
        push("hash", consumeName(), { isId })
      } else {
        i++
        push("delim", c)
      }
    } else if (startsNumber(i)) {
      consumeNumber()
      const num = s.slice(start, i)
      if (wouldStartIdent(i)) {
        push("dimension", num + consumeName())
      } else if (at(i) === "%") {
        i++
        push("percentage", num)
      } else {
        push("number", num)
      }
    } else if (c === "-" && at(i + 1) === "-" && at(i + 2) === ">") {
      i += 3
      push("cdc")
    } else if (c === "<" && s.startsWith("!--", i + 1)) {
      i += 4
      push("cdo")
    } else if (wouldStartIdent(i)) {
      const name = consumeName()
      if (at(i) === "(") {
        i++
        push("function", name)
      } else {
        push("ident", name)
      }
    } else if (c === "@" && wouldStartIdent(i + 1)) {
      i++
      push("at-keyword", consumeName())
    } else if (":;,[](){}".includes(c)) {
      i++
      push(c as TokenType, c)
    } else {
      i++
      push("delim", c)
    }
  }
  return tokens
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

interface ParseOptions {
  /** pseudo-elements are not allowed (inside `:not()`, `:is()`, `:has()`) */
  noPseudoElements?: boolean
  /** inside `:has()`, where `:has()` is not allowed */
  inHas?: boolean
}

const isDelim = (t: Token | undefined, c: string): boolean => t !== undefined && t.type === "delim" && t.value === c
const isOpen = (t: Token): boolean => t.type === "(" || t.type === "[" || t.type === "{" || t.type === "function"
const isClose = (t: Token): boolean => t.type === ")" || t.type === "]" || t.type === "}"

/**
 * Returns the index after the block or function starting at `pos`. A block
 * left open at the end of the input ends there.
 */
function skipBlock(tokens: Token[], pos: number): number {
  let depth = 0
  for (let k = pos; k < tokens.length; k++) {
    if (isOpen(tokens[k])) depth++
    else if (isClose(tokens[k]) && --depth === 0) return k + 1
  }
  return tokens.length
}

/** Returns the tokens inside the block or function starting at `pos`. */
function blockContents(tokens: Token[], pos: number): [Token[], number] {
  const end = skipBlock(tokens, pos)
  const last = tokens[end - 1]
  const contentEnd = (end - 1 > pos && last !== undefined && isClose(last)) ? end - 1 : end
  return [tokens.slice(pos + 1, contentEnd), end]
}

/** Removes leading and trailing whitespace tokens. */
function trim(tokens: Token[]): Token[] {
  let a = 0
  let b = tokens.length
  while (a < b && tokens[a].type === "whitespace") a++
  while (b > a && tokens[b - 1].type === "whitespace") b--
  return tokens.slice(a, b)
}

/** Splits tokens on top-level commas. */
function splitCommas(tokens: Token[]): Token[][] {
  const parts: Token[][] = []
  let part: Token[] = []
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k]
    if (t.type === ",") {
      parts.push(part)
      part = []
    } else if (isOpen(t)) {
      const end = skipBlock(tokens, k)
      part.push(...tokens.slice(k, end))
      k = end - 1
    } else {
      part.push(t)
    }
  }
  parts.push(part)
  return parts
}

/** Parses a selector list; any invalid selector makes the list invalid. */
function parseList(tokens: Token[], options: ParseOptions): Matcher[] {
  return splitCommas(tokens).map(part => parseComplex(trim(part), options))
}

/** Parses a forgiving selector list: invalid selectors are dropped. */
function parseForgivingList(tokens: Token[], options: ParseOptions): Matcher[] {
  const list: Matcher[] = []
  for (const part of splitCommas(tokens)) {
    try {
      list.push(parseComplex(trim(part), options))
    } catch (err) {
      if (!(err instanceof InvalidSelector)) throw err
    }
  }
  return list
}

/** Parses a relative selector list (the argument of `:has()`). */
function parseRelativeList(tokens: Token[], options: ParseOptions): Matcher[] {
  return splitCommas(tokens).map(part => parseRelative(trim(part), options))
}

type Combinator = " " | ">" | "+" | "~"

/**
 * Parses the combinators and compounds of a complex selector, starting at a
 * compound.
 */
function parseCompounds(tokens: Token[], options: ParseOptions): [Matcher[], Combinator[], boolean] {
  const compounds: Matcher[] = []
  const combinators: Combinator[] = []
  let pos = 0
  let pseudoElement = false
  for (; ;) {
    const [match, next, hasPseudoElement] = parseCompound(tokens, pos, options)
    compounds.push(match)
    pseudoElement = pseudoElement || hasPseudoElement
    pos = next
    if (pos >= tokens.length) break
    // a pseudo-element ends the selector
    if (hasPseudoElement) fail()
    let combinator: Combinator = " "
    const whitespace = tokens[pos].type === "whitespace"
    while (tokens[pos]?.type === "whitespace") pos++
    const t = tokens[pos]
    if (isDelim(t, ">") || isDelim(t, "+") || isDelim(t, "~")) {
      combinator = t.value as Combinator
      pos++
      while (tokens[pos]?.type === "whitespace") pos++
    } else if (!whitespace) {
      // compounds are separated by a combinator or white space
      fail()
    }
    if (pos >= tokens.length) fail()
    combinators.push(combinator)
  }
  return [compounds, combinators, pseudoElement]
}

/** Parses a complex selector. */
function parseComplex(tokens: Token[], options: ParseOptions): Matcher {
  if (tokens.length === 0) fail()
  const [compounds, combinators, pseudoElement] = parseCompounds(tokens, options)
  // pseudo-elements are not elements, so they never match one
  if (pseudoElement) return () => false
  return (e, scope) => matchComplex(compounds, combinators, compounds.length - 1, e, scope)
}

/** Parses a relative selector: a complex selector that may start with a combinator. */
function parseRelative(tokens: Token[], options: ParseOptions): Matcher {
  let first: Combinator = " "
  const t = tokens[0]
  if (isDelim(t, ">") || isDelim(t, "+") || isDelim(t, "~")) {
    first = t.value as Combinator
    tokens = trim(tokens.slice(1))
  }
  if (tokens.length === 0) fail()
  const [compounds, combinators] = parseCompounds(tokens, options)
  // the anchor element is the leftmost compound
  let anchor: Element | null = null
  const all: Matcher[] = [(e) => e === anchor, ...compounds]
  const allCombinators: Combinator[] = [first, ...combinators]
  const siblings = first === "+" || first === "~"
  return (e, scope) => {
    const previous = anchor
    anchor = e
    try {
      // candidates: descendants, or following siblings and their descendants
      if (!siblings) {
        for (const d of tree_getDescendantElements(e)) {
          if (matchComplex(all, allCombinators, all.length - 1, d, scope)) return true
        }
      } else {
        for (let sib = nextElementSibling(e); sib !== null; sib = nextElementSibling(sib)) {
          for (const d of tree_getDescendantElements(sib, true)) {
            if (matchComplex(all, allCombinators, all.length - 1, d, scope)) return true
          }
        }
      }
      return false
    } finally {
      anchor = previous
    }
  }
}

/**
 * Parses a namespace prefix and a name (`ns|name`, `|name`, `*|name` or
 * `name`), where name is an identifier or `*`.
 *
 * @returns namespace (`undefined` for any namespace), name and next position,
 * or `null` if there is no name at pos
 */
function parseQualifiedName(tokens: Token[], pos: number, allowUniversal: boolean):
  [string | null | undefined, string, number] | null {
  const isNameToken = (t: Token | undefined): boolean => t !== undefined &&
    (t.type === "ident" || (allowUniversal && isDelim(t, "*")))
  const t = tokens[pos]
  const nameOf = (t: Token): string => t.type === "ident" ? t.value : "*"
  if (isDelim(t, "|") && isNameToken(tokens[pos + 1])) {
    return [null, nameOf(tokens[pos + 1]), pos + 2]
  }
  if ((t?.type === "ident" || isDelim(t, "*")) && isDelim(tokens[pos + 1], "|") &&
    isNameToken(tokens[pos + 2])) {
    // there are no declared namespace prefixes
    if (t.type === "ident") fail()
    return [undefined, nameOf(tokens[pos + 2]), pos + 3]
  }
  if (isNameToken(t)) return [undefined, nameOf(t), pos + 1]
  return null
}

const userActionPseudoClasses = new Set(["hover", "active", "focus", "focus-within",
  "focus-visible", "target", "target-within", "visited", "host"])
const legacyPseudoElements = new Set(["before", "after", "first-line", "first-letter"])
const pseudoElements = new Set([...legacyPseudoElements, "marker", "placeholder",
  "selection", "backdrop", "file-selector-button", "target-text", "spelling-error",
  "grammar-error", "cue", "cue-region", "details-content"])
const functionalPseudoElements = new Set(["slotted", "part", "highlight", "cue", "cue-region"])

/**
 * Parses a compound selector at pos.
 *
 * @returns the matcher, the next position and whether the compound has a
 * pseudo-element
 */
function parseCompound(tokens: Token[], pos: number, options: ParseOptions): [Matcher, number, boolean] {
  const tests: Matcher[] = []
  let pseudoElement = false

  const qualified = parseQualifiedName(tokens, pos, true)
  if (qualified !== null) {
    const [ns, name] = qualified
    pos = qualified[2]
    if (ns !== undefined) tests.push(e => e._namespace === ns)
    if (name !== "*") {
      const lower = infraString.asciiLowercase(name)
      tests.push(e => e._localName === (isHTMLElementInHTMLDocument(e) ? lower : name))
    }
  }

  let empty = qualified === null
  for (; ;) {
    const t = tokens[pos]
    if (t === undefined) break
    if (t.type === "hash" || isDelim(t, ".") || t.type === "[") {
      // after a pseudo-element only pseudo-classes may follow
      if (pseudoElement) fail()
    }
    if (t.type === "hash") {
      if (!t.isId) fail()
      const id = t.value
      tests.push(e => {
        const value = element_getAnAttributeValue(e, "id")
        return quirks(e) ? infraString.asciiCaseInsensitiveMatch(value, id) : value === id
      })
      pos++
    } else if (isDelim(t, ".")) {
      const name = tokens[pos + 1]
      if (name === undefined || name.type !== "ident") fail()
      const cls = name.value
      tests.push(e => {
        const classes = element_getAnAttributeValue(e, "class")
        if (classes === "") return false
        const q = quirks(e)
        return classes.split(/[ \t\n\r\f]+/).some(c =>
          q ? infraString.asciiCaseInsensitiveMatch(c, cls) : c === cls)
      })
      pos += 2
    } else if (t.type === "[") {
      const [contents, next] = blockContents(tokens, pos)
      tests.push(parseAttribute(trim(contents)))
      pos = next
    } else if (t.type === ":") {
      const u = tokens[pos + 1]
      if (u === undefined) fail()
      if (u.type === ":") {
        // a pseudo-element
        if (options.noPseudoElements) fail()
        const v = tokens[pos + 2]
        if (v === undefined) fail()
        const name = infraString.asciiLowercase(v.value)
        if (v.type === "ident" && pseudoElements.has(name)) {
          pos += 3
        } else if (v.type === "function" && functionalPseudoElements.has(name)) {
          pos = skipBlock(tokens, pos + 2)
        } else {
          fail()
        }
        pseudoElement = true
      } else if (u.type === "ident") {
        const name = infraString.asciiLowercase(u.value)
        if (legacyPseudoElements.has(name)) {
          if (options.noPseudoElements) fail()
          pseudoElement = true
        } else {
          tests.push(pseudoClass(name))
        }
        pos += 2
      } else if (u.type === "function") {
        const [contents, next] = blockContents(tokens, pos + 1)
        tests.push(functionalPseudoClass(infraString.asciiLowercase(u.value), contents, options))
        pos = next
      } else {
        fail()
      }
    } else {
      break
    }
    empty = false
  }
  if (empty) fail()

  return [(e, scope) => tests.every(test => test(e, scope)), pos, pseudoElement]
}

/**
 * Attributes whose values are compared ASCII case-insensitively on HTML
 * elements in HTML documents (HTML, "Case-sensitivity of selectors").
 */
const caseInsensitiveAttributes = new Set(["accept", "accept-charset", "align", "alink",
  "axis", "bgcolor", "charset", "checked", "clear", "codetype", "color", "compact",
  "declare", "defer", "dir", "direction", "disabled", "enctype", "face", "frame",
  "hreflang", "http-equiv", "lang", "language", "link", "media", "method", "multiple",
  "nohref", "noresize", "noshade", "nowrap", "readonly", "rel", "rev", "rules", "scope",
  "scrolling", "selected", "shape", "target", "text", "type", "valign", "valuetype", "vlink"])

/** Parses the contents of an attribute selector. */
function parseAttribute(tokens: Token[]): Matcher {
  const qualified = parseQualifiedName(tokens, 0, false)
  if (qualified === null) fail()
  // an attribute without a namespace prefix has no namespace
  const ns = (qualified![0] === undefined && tokens[0].type === "ident") ? null : qualified![0]
  const name = qualified![1]
  const lower = infraString.asciiLowercase(name)
  let pos = qualified![2]
  while (tokens[pos]?.type === "whitespace") pos++

  const attributes = (e: Element): string[] => {
    const local = isHTMLElementInHTMLDocument(e) ? lower : name
    const values: string[] = []
    for (const attr of e._attributeList) {
      if (attr._localName === local && (ns === undefined || attr._namespace === ns)) {
        values.push(attr._value)
      }
    }
    return values
  }

  if (pos === tokens.length) return e => attributes(e).length !== 0

  // the matcher
  let op = ""
  const t = tokens[pos]
  if (isDelim(t, "=")) {
    op = "="
    pos++
  } else if (t.type === "delim" && "~|^$*".includes(t.value) && isDelim(tokens[pos + 1], "=")) {
    op = t.value + "="
    pos += 2
  } else {
    fail()
  }
  while (tokens[pos]?.type === "whitespace") pos++
  const v = tokens[pos]
  if (v === undefined || (v.type !== "ident" && v.type !== "string")) fail()
  const value = v.value
  pos++
  while (tokens[pos]?.type === "whitespace") pos++
  let flag = ""
  if (tokens[pos]?.type === "ident") {
    flag = infraString.asciiLowercase(tokens[pos].value)
    if (flag !== "i" && flag !== "s") fail()
    pos++
    while (tokens[pos]?.type === "whitespace") pos++
  }
  if (pos !== tokens.length) fail()

  const test = (actual: string, ci: boolean): boolean => {
    const a = ci ? infraString.asciiLowercase(actual) : actual
    const b = ci ? infraString.asciiLowercase(value) : value
    switch (op) {
      case "=": return a === b
      case "~=": return b !== "" && !/[ \t\n\r\f]/.test(b) && a.split(/[ \t\n\r\f]+/).includes(b)
      case "|=": return a === b || a.startsWith(b + "-")
      case "^=": return b !== "" && a.startsWith(b)
      case "$=": return b !== "" && a.endsWith(b)
      default: return b !== "" && a.includes(b)
    }
  }
  return e => {
    const ci = flag === "i" || (flag === "" && ns === null &&
      isHTMLElementInHTMLDocument(e) && caseInsensitiveAttributes.has(lower))
    return attributes(e).some(actual => test(actual, ci))
  }
}

/** Returns the matcher of a non-functional pseudo-class. */
function pseudoClass(name: string): Matcher {
  switch (name) {
    case "root": return e => e._parent !== null && Guard.isDocumentNode(e._parent)
    case "scope": return (e, scope) => Guard.isElementNode(scope) ? e === scope :
      (e._parent !== null && Guard.isDocumentNode(e._parent))
    case "empty": return e => {
      for (let child = e._firstChild; child !== null; child = child._nextSibling) {
        if (Guard.isElementNode(child)) return false
        if ((Guard.isTextNode(child)) && child._data.length !== 0) return false
      }
      return true
    }
    case "first-child": return e => previousElementSibling(e) === null
    case "last-child": return e => nextElementSibling(e) === null
    case "only-child": return e => previousElementSibling(e) === null && nextElementSibling(e) === null
    case "first-of-type": return e => nthIndex(e, false, sameType(e)) === 1
    case "last-of-type": return e => nthIndex(e, true, sameType(e)) === 1
    case "only-of-type": return e => nthIndex(e, false, sameType(e)) === 1 && nthIndex(e, true, sameType(e)) === 1
    case "defined": return e => e._customElementState === "uncustomized" || e._customElementState === "custom"
    case "link":
    case "any-link": return e => e._namespace === infraNamespace.HTML &&
      (e._localName === "a" || e._localName === "area") && e.hasAttribute("href")
    default:
      // these depend on user interaction or navigation, which do not exist here
      if (userActionPseudoClasses.has(name)) return () => false
      return fail()
  }
}

/** Returns the matcher of a functional pseudo-class. */
function functionalPseudoClass(name: string, args: Token[], options: ParseOptions): Matcher {
  const nested: ParseOptions = { noPseudoElements: true, inHas: options.inHas }
  switch (name) {
    case "not": {
      const list = parseList(trim(args), nested)
      return (e, scope) => !list.some(m => m(e, scope))
    }
    case "is":
    case "where": {
      const list = parseForgivingList(args, nested)
      return (e, scope) => list.some(m => m(e, scope))
    }
    case "has": {
      if (options.inHas) fail()
      const list = parseRelativeList(trim(args), { noPseudoElements: true, inHas: true })
      return (e, scope) => list.some(m => m(e, scope))
    }
    case "nth-child":
    case "nth-last-child": {
      // An+B [of S]
      let anb = args
      let filter: Matcher[] | null = null
      for (let k = 1; k < args.length; k++) {
        if (args[k].type === "ident" && infraString.asciiLowercase(args[k].value) === "of" &&
          args[k - 1].type === "whitespace") {
          anb = args.slice(0, k)
          filter = parseList(trim(args.slice(k + 1)), nested)
          break
        }
      }
      const [a, b] = parseAnB(anb)
      const last = name === "nth-last-child"
      return (e, scope) => {
        if (filter !== null && !filter.some(m => m(e, scope))) return false
        const of = filter === null ? null : (s: Element): boolean => filter!.some(m => m(s, scope))
        return nthMatches(a, b, nthIndex(e, last, of))
      }
    }
    case "nth-of-type":
    case "nth-last-of-type": {
      const [a, b] = parseAnB(args)
      const last = name === "nth-last-of-type"
      return e => nthMatches(a, b, nthIndex(e, last, sameType(e)))
    }
    case "lang": {
      const ranges = splitCommas(args).map(part => {
        const t = trim(part)
        if (t.length !== 1 || (t[0].type !== "ident" && t[0].type !== "string")) fail()
        return infraString.asciiLowercase(t[0].value)
      })
      return e => {
        const lang = language(e)
        if (lang === null) return false
        return ranges.some(range => range === "*" ? lang !== "" :
          lang === range || lang.startsWith(range + "-") ||
          (range.startsWith("*-") && ("-" + lang + "-").includes(range.slice(1) + "-")))
      }
    }
    case "host":
    case "host-context":
      // only match the shadow host from inside its shadow tree
      return () => false
    default:
      return fail()
  }
}

/**
 * Parses the An+B microsyntax.
 *
 * @param tokens - the tokens of the argument
 */
function parseAnB(tokens: Token[]): [number, number] {
  const t = trim(tokens)
  if (t.length === 0) fail()
  // the source text, with each whitespace run read as a single space
  const text = infraString.asciiLowercase(t.map(token =>
    token.type === "whitespace" ? " " : sourceOf(token)).join(""))
  if (text === "odd") return [2, 1]
  if (text === "even") return [2, 0]
  let m = /^([+-]?\d+)$/.exec(text)
  if (m !== null) return [0, parseInt(m[1], 10)]
  m = /^([+-]?)(\d*)n(?: ?([+-]) ?(\d+))?$/.exec(text)
  if (m === null) return fail()
  const a = (m[1] === "-" ? -1 : 1) * (m[2] === "" ? 1 : parseInt(m[2], 10))
  const b = m[3] === undefined ? 0 : (m[3] === "-" ? -1 : 1) * parseInt(m[4], 10)
  return [a, b]
}

/** The source text of a token, set while parsing. */
let source = ""
const sourceOf = (t: Token): string => source.slice(t.start, t.end)

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

function isHTMLElementInHTMLDocument(e: Element): boolean {
  return e._namespace === infraNamespace.HTML && e._nodeDocument._type === "html"
}

function quirks(e: Element): boolean {
  return e._nodeDocument._mode === "quirks"
}

function parentElement(e: Element): Element | null {
  const parent = e._parent
  return parent !== null && Guard.isElementNode(parent) ? parent : null
}

function previousElementSibling(e: Node): Element | null {
  for (let s = e._previousSibling; s !== null; s = s._previousSibling) {
    if (Guard.isElementNode(s)) return s
  }
  return null
}

function nextElementSibling(e: Node): Element | null {
  for (let s = e._nextSibling; s !== null; s = s._nextSibling) {
    if (Guard.isElementNode(s)) return s
  }
  return null
}

/** Returns a filter for elements with the same type as e. */
const sameType = (e: Element) => (s: Element): boolean =>
  s._localName === e._localName && s._namespace === e._namespace

/**
 * Returns the 1-based index of e among its element siblings that pass the
 * filter, counting from the end if `last` is true.
 */
function nthIndex(e: Element, last: boolean, test: ((s: Element) => boolean) | null): number {
  let index = 1
  for (let s = last ? nextElementSibling(e) : previousElementSibling(e); s !== null;
    s = last ? nextElementSibling(s) : previousElementSibling(s)) {
    if (test === null || test(s)) index++
  }
  return index
}

/** Whether index is An+B for some non-negative integer n. */
function nthMatches(a: number, b: number, index: number): boolean {
  if (a === 0) return index === b
  const n = (index - b) / a
  return Number.isInteger(n) && n >= 0
}

/** Returns the language of an element, in ASCII lowercase, or null if unknown. */
function language(e: Element): string | null {
  for (let node: Element | null = e; node !== null; node = parentElement(node)) {
    for (const attr of node._attributeList) {
      if (attr._localName === "lang" && attr._namespace === infraNamespace.XML) {
        return infraString.asciiLowercase(attr._value)
      }
    }
    for (const attr of node._attributeList) {
      if (attr._localName === "lang" && attr._namespace === null) {
        return infraString.asciiLowercase(attr._value)
      }
    }
  }
  return null
}

/**
 * Matches an element against compounds[0..k] of a complex selector, where
 * compounds[k] is matched against e.
 */
function matchComplex(compounds: Matcher[], combinators: Combinator[], k: number,
  e: Element, scope: Node | null): boolean {
  if (!compounds[k](e, scope)) return false
  if (k === 0) return true
  switch (combinators[k - 1]) {
    case " ":
      for (let a = parentElement(e); a !== null; a = parentElement(a)) {
        if (matchComplex(compounds, combinators, k - 1, a, scope)) return true
      }
      return false
    case ">": {
      const p = parentElement(e)
      return p !== null && matchComplex(compounds, combinators, k - 1, p, scope)
    }
    case "+": {
      const s = previousElementSibling(e)
      return s !== null && matchComplex(compounds, combinators, k - 1, s, scope)
    }
    default:
      for (let s = previousElementSibling(e); s !== null; s = previousElementSibling(s)) {
        if (matchComplex(compounds, combinators, k - 1, s, scope)) return true
      }
      return false
  }
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

/**
 * Parses a selector list.
 *
 * @param selectors - selectors string
 */
export function selectors_parse(selectors: string): SelectorList {
  selectors = String(selectors)
  const previous = source
  try {
    source = preprocess(selectors)
    const tokens = trim(tokenize(source))
    return parseList(tokens, {})
  } catch (err) {
    if (err instanceof InvalidSelector) throw new SyntaxError(`Invalid selector: ${selectors}`)
    throw err
  } finally {
    source = previous
  }
}

/**
 * Matches an element against a parsed selector list.
 *
 * @param list - selector list
 * @param element - the element to match
 * @param scope - the scoping root
 */
export function selectors_matchesElement(list: SelectorList, element: Element,
  scope: Node | null = element): boolean {
  return list.some(m => m(element, scope))
}

/**
 * Matches elements with the given selectors.
 *
 * @param selectors - selectors
 * @param node - the node to match against
 */
export function selectors_scopeMatchASelectorsString(selectors: string, node: Node):
  Element[] {
  /**
   * 1. Let s be the result of parse a selector selectors. [SELECTORS4]
   * 2. If s is failure, then throw a "SyntaxError" DOMException.
   * 3. Return the result of match a selector against a tree with s and node’s
   * root using scoping root node. [SELECTORS4].
   */
  const s = selectors_parse(selectors)
  const result: Element[] = []
  for (const e of tree_getDescendantElements(node)) {
    if (selectors_matchesElement(s, e, node)) result.push(e)
  }
  return result
}
