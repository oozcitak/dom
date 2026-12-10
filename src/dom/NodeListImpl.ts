import { dom } from "./DOMImpl"
import { Node, NodeList } from "./interfaces"
import { legacyPlatformObjectHandler } from "../util/LegacyPlatformObject"

/**
 * Represents an ordered set of nodes: either the live list of a node's
 * children, or a static list of nodes.
 */
export class NodeListImpl implements NodeList {

  _live: boolean = true
  _root: Node
  _filter: ((node: Node) => any) | null = null
  _length = 0
  /** the nodes of a static list, `null` for a live list */
  _items: Node[] | null = null
  /** last child found by item(), so indexed loops over a live list are not quadratic */
  _cache: { version: number, index: number, node: Node | null } = { version: -1, index: 0, node: null }

  /**
   * Initializes a new instance of `NodeList`.
   * 
   * @param root - root node
   * @param items - the nodes of a static list, or `null` for a live list
   */
  private constructor(root: Node, items: Node[] | null) {
    this._root = root
    this._items = items
    this._live = (items === null)

    return new Proxy(this, handler)
  }

  /** @inheritdoc */
  get length(): number {
    /**
     * The length attribute must return the number of nodes represented 
     * by the collection.
     */
    return this._items === null ? this._root._childCount : this._items.length
  }

  /** @inheritdoc */
  item(index: number): Node | null {
    /**
     * The item(index) method must return the indexth node in the collection. 
     * If there is no indexth node in the collection, then the method must 
     * return null.
     */
    index = index >>> 0 // WebIDL unsigned long
    if (index > this.length - 1) return null
    if (this._items !== null) return this._items[index]

    // walk from the nearest of the first child, the last child and the cached child
    const length = this._root._childCount
    const cache = this._cache
    let i = 0
    let node = this._root._firstChild
    if (cache.version === dom._treeVersion && Math.abs(cache.index - index) < index) {
      i = cache.index
      node = cache.node
    }
    if (length - 1 - index < Math.abs(i - index)) {
      i = length - 1
      node = this._root._lastChild
    }
    while (node !== null && i < index) { node = node._nextSibling; i++ }
    while (node !== null && i > index) { node = node._previousSibling; i-- }

    cache.version = dom._treeVersion
    cache.index = index
    cache.node = node
    return node
  }

  /** @inheritdoc */
  [index: number]: Node | undefined

  /** @inheritdoc */
  keys(): Iterable<number> {
    return {
      [Symbol.iterator]: function (this: NodeListImpl): Iterator<number> {
        let index = 0

        return {
          next: function (this: NodeListImpl): IteratorResult<number> {
            if (index === this.length) {
              return { done: true, value: null }
            } else {
              return { done: false, value: index++ }
            }
          }.bind(this)
        }
      }.bind(this)
    }
  }

  /** @inheritdoc */
  values(): Iterable<Node> {
    return {
      [Symbol.iterator]: function (this: NodeListImpl): Iterator<Node> {

        const it = this[Symbol.iterator]()

        return {
          next(): IteratorResult<Node> {
            return it.next()
          }
        }
      }.bind(this)
    }
  }

  /** @inheritdoc */
  entries(): Iterable<[number, Node]> {
    return {
      [Symbol.iterator]: function (this: NodeListImpl): Iterator<[number, Node]> {

        const it = this[Symbol.iterator]()
        let index = 0

        return {
          next(): IteratorResult<[number, Node]> {
            const itResult = it.next()
            if (itResult.done) {
              return { done: true, value: null }
            } else {
              return { done: false, value: [index++, itResult.value] }
            }
          }
        }
      }.bind(this)
    }
  }

  /** @inheritdoc */
  [Symbol.iterator](): Iterator<Node> {
    if (this._items !== null) return this._items[Symbol.iterator]()
    return new ChildNodesIterator(this._root)
  }

  /** @inheritdoc */
  forEach(callback: ((node: Node, index: number, list: NodeList) => any),
    thisArg?: any): void {
    if (thisArg === undefined) {
      thisArg = dom.window
    }

    let index = 0
    if (this._items !== null) {
      for (const node of this._items) callback.call(thisArg, node, index++, this)
      return
    }
    for (let node = this._root._firstChild; node !== null; node = node._nextSibling) {
      callback.call(thisArg, node, index++, this)
    }
  }

  /**
   * Creates a new `NodeList`.
   * 
   * @param root - root node
   * @param items - the nodes of a static list, or `null` for the live list of
   * root's children
   */
  static _create(root: Node, items: Node[] | null = null): NodeListImpl {
    return new NodeListImpl(root, items)
  }
}

/**
 * Iterates over children by following sibling links.
 */
class ChildNodesIterator implements IterableIterator<Node> {
  private _next: Node | null = null
  private _started = false

  constructor(private _root: Node) { }

  next(): IteratorResult<Node> {
    // the first child is read on the first call, as the list is live
    if (!this._started) {
      this._started = true
      this._next = this._root._firstChild
    }
    const value = this._next
    if (value === null) return { done: true, value: undefined }
    // read the next sibling now, so removing the current node does not end the iteration
    this._next = value._nextSibling
    return { done: false, value }
  }

  [Symbol.iterator](): IterableIterator<Node> { return this }
}

const handler = legacyPlatformObjectHandler(NodeListImpl.prototype,
  ['_live', '_root', '_filter', '_length', '_items', '_cache'])
