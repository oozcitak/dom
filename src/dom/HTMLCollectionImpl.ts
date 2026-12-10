import { Node, Element, HTMLCollection } from "./interfaces"
import { namespace as infraNamespace } from "@oozcitak/infra"
import { tree_getFirstDescendantNode, tree_getNextDescendantNode } from "../algorithm"
import { Guard } from "../util"
import { legacyPlatformObjectHandler } from "../util/LegacyPlatformObject"

/**
 * Represents a collection of elements.
 */
export class HTMLCollectionImpl implements HTMLCollection {

  _live: boolean = true
  _root: Node
  _filter: ((element: Element) => boolean)

  /**
   * Initializes a new instance of `HTMLCollection`.
   * 
   * @param root - root node
   * @param filter - node filter
   */
  private constructor(root: Node, filter: ((element: Element) => boolean)) {
    this._root = root
    this._filter = filter

    return new Proxy(this, handler)
  }

  /** @inheritdoc */
  get length(): number {
    /**
     * The length attribute’s getter must return the number of nodes
     * represented by the collection.
     */
    let count = 0
    let node = tree_getFirstDescendantNode(this._root, false, false,
      (e) => Guard.isElementNode(e) && this._filter(e))
    while (node !== null) {
      count++
      node = tree_getNextDescendantNode(this._root, node, false, false,
        (e) => Guard.isElementNode(e) && this._filter(e))
    }
    return count
  }

  /** @inheritdoc */
  item(index: number): Element | null {
    /**
     * The item(index) method, when invoked, must return the indexth element 
     * in the collection. If there is no indexth element in the collection, 
     * then the method must return null.
     */
    index = index >>> 0 // WebIDL unsigned long
    let i = 0
    let node = tree_getFirstDescendantNode(this._root, false, false,
      (e) => Guard.isElementNode(e) && this._filter(e)) as Element | null
    while (node !== null) {
      if (i === index)
        return node
      else
        i++

      node = tree_getNextDescendantNode(this._root, node, false, false,
        (e) => Guard.isElementNode(e) && this._filter(e)) as Element | null
    }

    return null
  }

  /** @inheritdoc */
  namedItem(key: string): Element | null {
    /**
     * 1. If key is the empty string, return null.
     * 2. Return the first element in the collection for which at least one of
     * the following is true:
     * - it has an ID which is key;
     * - it is in the HTML namespace and has a name attribute whose value is key;
     * or null if there is no such element.
     */
    key = String(key) // WebIDL DOMString
    if (key === '') return null

    let ele = tree_getFirstDescendantNode(this._root, false, false,
      (e) => Guard.isElementNode(e) && this._filter(e)) as Element | null

    while (ele != null) {
      if (ele._uniqueIdentifier === key) {
        return ele
      } else if (ele._namespace === infraNamespace.HTML) {
        for (let i = 0; i < ele._attributeList.length; i++) {
          const attr = ele._attributeList[i];
          if (attr._localName === "name" && attr._namespace === null &&
            attr._namespacePrefix === null && attr._value === key)
            return ele
        }
      }

      ele = tree_getNextDescendantNode(this._root, ele, false, false,
        (e) => Guard.isElementNode(e) && this._filter(e)) as Element | null
    }

    return null
  }

  /** @inheritdoc */
  [Symbol.iterator](): Iterator<Element> {
    const root = this._root
    const filter = this._filter
    // the first element is found on the first call, as the collection is live
    let started = false
    let currentNode: Element | null = null

    return {
      next(): IteratorResult<Element> {
        if (!started) {
          started = true
          currentNode = tree_getFirstDescendantNode(root,
            false, false, (e) => Guard.isElementNode(e) && filter(e)) as Element | null
        }
        if (currentNode === null) {
          return { done: true, value: null }
        } else {
          const result = { done: false, value: currentNode }
          currentNode = tree_getNextDescendantNode(root, currentNode,
            false, false, (e) => Guard.isElementNode(e) && filter(e)) as Element | null
          return result
        }
      }
    }
  }

  /** @inheritdoc */
  [index: number]: Element | undefined

  /** @inheritdoc */
  [key: string]: any

  /**
   * Returns the supported property names: IDs and, for elements in the HTML
   * namespace, non-empty name attributes, in tree order without duplicates.
   */
  _supportedPropertyNames(): Set<string> {
    const names = new Set<string>()
    for (const ele of this) {
      if (ele._uniqueIdentifier) names.add(ele._uniqueIdentifier)
      if (ele._namespace === infraNamespace.HTML) {
        for (const attr of ele._attributeList) {
          if (attr._localName === "name" && attr._namespace === null && attr._value !== '')
            names.add(attr._value)
        }
      }
    }
    return names
  }

  /**
   * Creates a new `HTMLCollection`.
   * 
   * @param root - root node
   * @param filter - node filter
   */
  static _create(root: Node,
    filter: ((element: Element) => boolean) = (() => true)): HTMLCollectionImpl {
    return new HTMLCollectionImpl(root, filter)
  }
}

const handler = legacyPlatformObjectHandler(HTMLCollectionImpl.prototype,
  ['_live', '_root', '_filter'], (t, name) => t.namedItem(name), (t) => t._supportedPropertyNames())
