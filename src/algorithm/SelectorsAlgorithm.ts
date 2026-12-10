import { SyntaxError } from "../dom/DOMException"
import { Element, Node } from "../dom/interfaces"
import { namespace as infraNamespace } from "@oozcitak/infra"
import { tree_getDescendantElements } from "./TreeAlgorithm"
import { element_getAnAttributeValue } from "./ElementAlgorithm"

/**
 * A parsed selector list: each item is a compound selector, i.e. a list of
 * conditions an element must all meet.
 *
 * shortcut: only basic selectors are supported (type, universal, #id, .class,
 * [attr] and [attr=value]), combined into compounds and comma separated lists.
 * Combinators, pseudo-classes, namespace prefixes, other attribute operators
 * and escapes throw a SyntaxError; implement them when a caller needs one.
 */
export type SelectorList = ((e: Element) => boolean)[][]

const IDENT = String.raw`-?[A-Za-z_\u0080-￿][\w\u0080-￿-]*`
const PART = new RegExp(String.raw`[ \t\n\r\f]*,[ \t\n\r\f]*|(\*|${IDENT})|#(${IDENT})|\.(${IDENT})` +
  String.raw`|\[[ \t\n\r\f]*(${IDENT})[ \t\n\r\f]*(?:=[ \t\n\r\f]*(?:"([^"]*)"|'([^']*)'|(${IDENT}))[ \t\n\r\f]*)?\]`, "y")

/**
 * Parses a selector list.
 *
 * @param selectors - selectors string
 */
export function selectors_parse(selectors: string): SelectorList {
  const fail = (): never => { throw new SyntaxError(`Invalid selector: ${selectors}`) }
  
  const s = selectors.replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, "")
  const list: SelectorList = [[]]
  PART.lastIndex = 0
  while (PART.lastIndex < s.length) {
    const m = PART.exec(s) ?? fail()
    const compound = list[list.length - 1]
    const [, type, id, cls, attr] = m
    if (type !== undefined) {
      // a type selector can only start a compound
      if (compound.length !== 0) fail()
      const lower = type.toLowerCase()
      compound.push(e => type === "*" || e._localName === (isHTML(e) ? lower : type))
    } else if (id !== undefined) {
      compound.push(e => element_getAnAttributeValue(e, "id") === id)
    } else if (cls !== undefined) {
      compound.push(e => element_getAnAttributeValue(e, "class").split(/[ \t\n\r\f]+/).includes(cls))
    } else if (attr !== undefined) {
      const value = m[5] ?? m[6] ?? m[7]
      compound.push(value === undefined ?
        e => e.hasAttribute(attr) :
        e => e.getAttribute(attr) === value)
    } else {
      // a comma
      if (compound.length === 0) fail()
      list.push([])
    }
  }
  if (list[list.length - 1].length === 0) fail()
  return list
}

function isHTML(e: Element): boolean {
  return e._namespace === infraNamespace.HTML && e._nodeDocument._type === "html"
}

/**
 * Matches an element against a parsed selector list.
 *
 * @param list - selector list
 * @param element - the element to match
 */
export function selectors_matchesElement(list: SelectorList, element: Element): boolean {
  return list.some(compound => compound.every(test => test(element)))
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
    if (selectors_matchesElement(s, e)) result.push(e)
  }
  return result
}
