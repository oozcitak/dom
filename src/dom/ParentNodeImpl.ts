import { Node, HTMLCollection, NodeList, Element, ParentNode } from "./interfaces"
import { Cast, Guard } from "../util"
import {
  create_htmlCollection, create_nodeListStatic,
  parentNode_convertNodesIntoANode, selectors_scopeMatchASelectorsString,
  mutation_preInsert, mutation_append, mutation_ensurePreInsertionValidity,
  mutation_replaceAll, mutation_move, tree_childNodes, idl_node
} from "../algorithm"

/**
 * Represents a mixin that extends parent nodes that can have children.
 * This mixin is implemented by {@link Element}, {@link Document} and
 * {@link DocumentFragment}.
 */
export class ParentNodeImpl implements ParentNode {

  /** @inheritdoc */
  get children(): HTMLCollection {
    /**
     * The children attribute’s getter must return an HTMLCollection collection 
     * rooted at context object matching only element children.
     */
    // WebIDL [SameObject]
    const node = Cast.asNode(this) as Node & { _children?: HTMLCollection }
    if (node._children === undefined) {
      node._children = create_htmlCollection(node, (ele) => ele._parent === node)
    }
    return node._children
  }

  /** @inheritdoc */
  get firstElementChild(): Element | null {
    /**
     * The firstElementChild attribute’s getter must return the first child 
     * that is an element, and null otherwise.
     */
    let node = Cast.asNode(this)._firstChild

    while (node) {
      if (Guard.isElementNode(node))
        return node
      else
        node = node._nextSibling
    }
    return null
  }

  /** @inheritdoc */
  get lastElementChild(): Element | null {
    /**
     * The lastElementChild attribute’s getter must return the last child that
     * is an element, and null otherwise.
     */
    let node = Cast.asNode(this)._lastChild

    while (node) {
      if (Guard.isElementNode(node))
        return node
      else
        node = node._previousSibling
    }
    return null
  }

  /** @inheritdoc */
  get childElementCount(): number {
    /**
     * The childElementCount attribute’s getter must return the number of 
     * children of context object that are elements.
     */
    let count = 0
    for (let childNode = Cast.asNode(this)._firstChild; childNode !== null; childNode = childNode._nextSibling) {
      if (Guard.isElementNode(childNode))
        count++
    }

    return count
  }

  /** @inheritdoc */
  prepend(...nodes: (Node | string)[]): void {
    /**
     * 1. Let node be the result of converting nodes into a node given nodes 
     * and context object’s node document.
     * 2. Pre-insert node into context object before the context object’s first 
     * child.
     */
    const node = Cast.asNode(this)

    const childNode = parentNode_convertNodesIntoANode(nodes, node._nodeDocument)
    mutation_preInsert(childNode, node, node._firstChild)
  }

  /** @inheritdoc */
  append(...nodes: (Node | string)[]): void {
    /**
     * 1. Let node be the result of converting nodes into a node given nodes 
     * and context object’s node document.
     * 2. Append node to context object.
     */
    const node = Cast.asNode(this)

    const childNode = parentNode_convertNodesIntoANode(nodes, node._nodeDocument)
    mutation_append(childNode, node)
  }

  /** @inheritdoc */
  replaceChildren(...nodes: (Node | string)[]): void {
    /**
     * 1. Let node be the result of converting nodes into a node given nodes
     * and this’s node document.
     * 2. Ensure pre-insert validity given node, this, null, and this’s
     * children.
     * 3. Replace all with node within this.
     */
    const node = Cast.asNode(this)

    const childNode = parentNode_convertNodesIntoANode(nodes, node._nodeDocument)
    mutation_ensurePreInsertionValidity(childNode, node, null, tree_childNodes(node))
    mutation_replaceAll(childNode, node)
  }

  /** @inheritdoc */
  moveBefore(node: Node, child: Node | null): void {
    /**
     * 1. Let referenceChild be child.
     * 2. If referenceChild is node, then set referenceChild to node’s next
     * sibling.
     * 3. Move node into this before referenceChild.
     */
    if (arguments.length < 2) throw new TypeError("2 arguments required.")
    node = idl_node(node)
    child = idl_node(child, true)
    const referenceChild = child === node ? node._nextSibling : child
    mutation_move(node, Cast.asNode(this), referenceChild)
  }

  /** @inheritdoc */
  querySelector(selectors: string): Element | null {
    /**
     * The querySelector(selectors) method, when invoked, must return the first
     * result of running scope-match a selectors string selectors against
     * context object, if the result is not an empty list, and null otherwise.
     */
    if (arguments.length === 0) throw new TypeError("1 argument required.")
    const node = Cast.asNode(this)

    const result = selectors_scopeMatchASelectorsString(selectors, node)
    return (result.length === 0 ? null : result[0])
  }

  /** @inheritdoc */
  querySelectorAll(selectors: string): NodeList {
    /**
     * The querySelectorAll(selectors) method, when invoked, must return the 
     * static result of running scope-match a selectors string selectors against
     * context object.
     */
    if (arguments.length === 0) throw new TypeError("1 argument required.")
    const node = Cast.asNode(this)

    const result = selectors_scopeMatchASelectorsString(selectors, node)
    return create_nodeListStatic(node, result)
  }

}
