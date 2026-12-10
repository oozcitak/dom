import { dom } from "../dom/DOMImpl"
import { HierarchyRequestError, NotFoundError } from "../dom/DOMException"
import { NodeType, Node, Element } from "../dom/interfaces"
import { Guard } from "../util"
import { isEmpty } from "@oozcitak/util"
import {
  customElement_enqueueACustomElementCallbackReaction,
  customElement_tryToUpgrade
} from "./CustomElementAlgorithm"
import {
  tree_index, tree_rootNode, tree_isDescendantOf, tree_childNodes,
  tree_getFirstDescendantNode, tree_getNextDescendantNode,
  tree_isHostIncludingAncestorOf
} from "./TreeAlgorithm"
import { nodeIterator_iteratorList } from "./NodeIteratorAlgorithm"
import {
  shadowTree_assignASlot, shadowTree_signalASlotChange,
  shadowTree_assignSlotablesForATree, shadowTree_isConnected,
  shadowTree_isAssigned, shadowTree_assignSlotables
} from "./ShadowTreeAlgorithm"
import {
  observer_queueTreeMutationRecord, observer_addTransientRegisteredObservers
} from "./MutationObserverAlgorithm"
import {
  dom_runChildrenChangedSteps, dom_runRemovingSteps,
  dom_runNodeIteratorPreRemovingSteps, dom_runInsertionSteps
} from "./DOMAlgorithm"
import { document_adopt } from "./DocumentAlgorithm"

/**
 * Ensures pre-insertion validity of a node into a parent before a
 * child.
 *
 * @param node - node to insert
 * @param parent - parent node to receive node
 * @param child - child node to insert node before
 * @param childrenToExclude - children of parent to ignore in document checks
 */
export function mutation_ensurePreInsertionValidity(node: Node, parent: Node,
  child: Node | null, childrenToExclude: Node[] = []): void {
  const parentNodeType = parent._nodeType
  const nodeNodeType = node._nodeType

  /**
   * 1. If parent is not a Document, DocumentFragment, or Element node,
   * then throw a "HierarchyRequestError" DOMException.
   */
  if (parentNodeType !== NodeType.Document &&
    parentNodeType !== NodeType.DocumentFragment &&
    parentNodeType !== NodeType.Element)
    throw new HierarchyRequestError(`Only document, document fragment and element nodes can contain child nodes. Parent node is ${parent.nodeName}.`)

  /**
   * 2. If node is a host-including inclusive ancestor of parent, then throw a
   * "HierarchyRequestError" DOMException.
   */
  // a childless node that hosts no shadow tree can only be its own inclusive ancestor
  if ((node._firstChild === null && !(node as Element)._shadowRoot) ?
    node === parent : tree_isHostIncludingAncestorOf(parent, node, true))
    throw new HierarchyRequestError(`The node to be inserted cannot be an inclusive ancestor of parent node. Node is ${node.nodeName}, parent node is ${parent.nodeName}.`)

  /**
   * 3. If child is non-null and its parent is not parent, then throw a
   * "NotFoundError" DOMException.
   */
  if (child !== null && child._parent !== parent)
    throw new NotFoundError(`The reference child node cannot be found under parent node. Child node is ${child.nodeName}, parent node is ${parent.nodeName}.`)

  /**
   * 4. If node is not a DocumentFragment, DocumentType, Element, or
   * CharacterData node, then throw a "HierarchyRequestError" DOMException.
   */
  if (nodeNodeType !== NodeType.DocumentFragment &&
    nodeNodeType !== NodeType.DocumentType &&
    nodeNodeType !== NodeType.Element &&
    !Guard.isCharacterDataNode(node))
    throw new HierarchyRequestError(`Only document fragment, document type, element, text, processing instruction, cdata section or comment nodes can be inserted. Node is ${node.nodeName}.`)

  /**
   * 5. If parent is not a document:
   * 5.1. If node is a doctype, then throw a "HierarchyRequestError"
   * DOMException.
   * 5.2. Return.
   */
  if (parentNodeType !== NodeType.Document) {
    if (nodeNodeType === NodeType.DocumentType)
      throw new HierarchyRequestError(`A document type node can only be inserted under a document node. Parent node is ${parent.nodeName}.`)
    return
  }

  /**
   * 6. If node is a Text node, then throw a "HierarchyRequestError"
   * DOMException.
   * 7. If node is a CharacterData node, then return.
   */
  if (Guard.isTextNode(node))
    throw new HierarchyRequestError(`Cannot insert a text node as a child of a document node. Node is ${node.nodeName}.`)
  if (Guard.isCharacterDataNode(node)) return

  const isExcluded = (n: Node) => childrenToExclude.includes(n)
  const hasChild = (type: NodeType) => {
    for (let c = parent._firstChild; c !== null; c = c._nextSibling) {
      if (c._nodeType === type && !isExcluded(c)) return true
    }
    return false
  }

  /**
   * 8. If node is a DocumentFragment node:
   * 8.1. If node has more than one element child or has a Text node child,
   * then throw a "HierarchyRequestError" DOMException.
   * 8.2. If node has no element child, then return.
   */
  if (nodeNodeType === NodeType.DocumentFragment) {
    let eleCount = 0
    for (let childNode = node._firstChild; childNode !== null; childNode = childNode._nextSibling) {
      if (childNode._nodeType === NodeType.Element)
        eleCount++
      else if (Guard.isTextNode(childNode))
        throw new HierarchyRequestError(`Cannot insert a text node as a child of a document node. Node is ${childNode.nodeName}.`)
    }
    if (eleCount > 1)
      throw new HierarchyRequestError(`A document node can only have one document element node. Document fragment to be inserted has ${eleCount} element nodes.`)
    if (eleCount === 0) return
  }

  /**
   * 9. If node is a DocumentFragment or Element node:
   * 9.1. If any of the following are true:
   * - parent has an element child that childrenToExclude does not contain;
   * - child is non-null and a doctype is following child; or
   * - child is a doctype that childrenToExclude does not contain,
   * then throw a "HierarchyRequestError" DOMException.
   * 9.2. Return.
   */
  if (nodeNodeType === NodeType.DocumentFragment || nodeNodeType === NodeType.Element) {
    if (hasChild(NodeType.Element))
      throw new HierarchyRequestError(`The document node already has a document element node.`)
    if (child !== null) {
      if (child._nodeType === NodeType.DocumentType && !isExcluded(child))
        throw new HierarchyRequestError(`Cannot insert an element node before a document type node.`)
      for (let sibling = child._nextSibling; sibling; sibling = sibling._nextSibling) {
        if (sibling._nodeType === NodeType.DocumentType)
          throw new HierarchyRequestError(`Cannot insert an element node before a document type node.`)
      }
    }
    return
  }

  /**
   * 10. Assert: node is a doctype.
   * 11. If any of the following are true:
   * - parent has a doctype child that childrenToExclude does not contain;
   * - child is non-null and an element is preceding child; or
   * - child is null and parent has an element child that childrenToExclude
   * does not contain,
   * then throw a "HierarchyRequestError" DOMException.
   */
  if (hasChild(NodeType.DocumentType))
    throw new HierarchyRequestError(`Document already has a document type node. Node is ${node.nodeName}.`)
  if (child !== null) {
    for (let sibling = child._previousSibling; sibling; sibling = sibling._previousSibling) {
      if (sibling._nodeType === NodeType.Element)
        throw new HierarchyRequestError(`Cannot insert a document type node before an element node. Node is ${node.nodeName}.`)
    }
  } else if (hasChild(NodeType.Element)) {
    throw new HierarchyRequestError(`Cannot insert a document type node before an element node. Node is ${node.nodeName}.`)
  }
}

/**
 * Ensures pre-insertion validity of a node into a parent before a
 * child, then inserts it.
 *
 * @param node - node to insert
 * @param parent - parent node to receive node
 * @param child - child node to insert node before
 */
export function mutation_preInsert(node: Node, parent: Node,
  child: Node | null): Node {
  /**
   * 1. Ensure pre-insert validity given node, parent, child, and « ».
   * 2. Let referenceChild be child.
   * 3. If referenceChild is node, then set referenceChild to node’s next
   * sibling.
   * 4. Insert node into parent before referenceChild.
   * 5. Return node.
   */
  mutation_ensurePreInsertionValidity(node, parent, child)

  let referenceChild = child
  if (referenceChild === node)
    referenceChild = node._nextSibling

  mutation_insert(node, parent, referenceChild)

  return node
}

/**
 * Inserts a node into a parent node before the given child node.
 *
 * @param node - node to insert
 * @param parent - parent node to receive node
 * @param child - child node to insert node before
 * @param suppressObservers - whether to notify observers
 */
export function mutation_insert(node: Node, parent: Node, child: Node | null,
  suppressObservers?: boolean): void {

  // Optimized common case
  if (child === null && node._nodeType !== NodeType.DocumentFragment) {
    mutation_insert_single(node, parent, suppressObservers)
    return
  }

  /**
   * 1. Let nodes be node’s children, if node is a DocumentFragment node;
   * otherwise « node ».
   * 2. Let count be nodes’s size.
   * 3. If count is 0, then return.
   */
  const nodes = node._nodeType === NodeType.DocumentFragment ?
    tree_childNodes(node) : [node]
  const count = nodes.length
  if (count === 0) return

  /**
   * 4. If node is a DocumentFragment node:
   * 4.1. Remove its children with suppressObservers set to true.
   * 4.2. Queue a tree mutation record for node with « », nodes, null, and
   * null.
   */
  if (node._nodeType === NodeType.DocumentFragment) {
    while (node._firstChild) {
      mutation_remove(node._firstChild, node, true)
    }
    if (dom.features.mutationObservers) {
      observer_queueTreeMutationRecord(node, [], nodes, null, null)
    }
  }

  /**
   * 7.1. Adopt node into parent’s node document.
   *
   * Adoption is done for all nodes up front (before steps 5 and 6) so that a
   * node already in parent is removed before child’s index and previousSibling
   * are read; otherwise node could be reported as its own previous sibling.
   */
  for (const n of nodes) {
    document_adopt(n, parent._nodeDocument)
  }

  /**
   * 5. If child is non-null:
   * 5.1. For each live range whose start node is parent and start offset is
   * greater than child’s index: increase its start offset by count.
   * 5.2. For each live range whose end node is parent and end offset is
   * greater than child’s index: increase its end offset by count.
   */
  if (child !== null && dom.rangeList.size !== 0) {
    const index = tree_index(child)
    for (const range of dom.rangeList) {
      if (range._start[0] === parent && range._start[1] > index) {
        range._start[1] += count
      }
      if (range._end[0] === parent && range._end[1] > index) {
        range._end[1] += count
      }
    }
  }

  /**
   * 6. Let previousSibling be child’s previous sibling or parent’s last
   * child if child is null.
   */
  const previousSibling = (child ? child._previousSibling : parent._lastChild)

  /**
   * 7. For each node in nodes, in tree order:
   */
  for (const node of nodes) {
    /**
     * 7.2. If child is null, then append node to parent’s children.
     * 7.3. Otherwise, insert node into parent’s children before child’s
     * index.
     */
    linkChild(node, parent, child)
    runInsertSteps(node, parent)
  }

  /**
   * 8. If suppressObservers is false, then queue a tree mutation record
   * for parent with nodes, « », previousSibling, and child.
   * 9. Run the children changed steps for parent.
   */
  if (dom.features.mutationObservers) {
    if (!suppressObservers) {
      observer_queueTreeMutationRecord(parent, nodes, [],
        previousSibling, child)
    }
  }
  if (dom.features.steps) {
    dom_runChildrenChangedSteps(parent)
  }

  /**
   * 10-12. Run the post-connection steps for connected inclusive
   * descendants. No post-connection steps are defined for XML documents.
   */
}

/**
 * Inserts a node into a parent node. Optimized routine for the common case where
 * node is not a document fragment node and is appended to parent.
 *
 * @param node - node to insert
 * @param parent - parent node to receive node
 * @param suppressObservers - whether to notify observers
 */
function mutation_insert_single(node: Node, parent: Node,
  suppressObservers?: boolean): void {

  /**
   * 7.1. Adopt node into parent’s node document. See mutation_insert for why
   * this is done first.
   */
  document_adopt(node, parent._nodeDocument)

  /**
   * 6. Let previousSibling be parent’s last child.
   */
  const previousSibling = parent._lastChild

  /**
   * 7.2. Append node to parent’s children.
   */
  linkChild(node, parent, null)
  runInsertSteps(node, parent)

  /**
   * 8. If suppressObservers is false, then queue a tree mutation record
   * for parent with nodes, « », previousSibling, and child.
   * 9. Run the children changed steps for parent.
   */
  if (dom.features.mutationObservers) {
    if (!suppressObservers) {
      observer_queueTreeMutationRecord(parent, [node], [],
        previousSibling, null)
    }
  }
  if (dom.features.steps) {
    dom_runChildrenChangedSteps(parent)
  }
}

/**
 * Sets parent and sibling pointers of a node just added to parent’s children
 * before child (or at the end if child is null).
 */
function linkChild(node: Node, parent: Node, child: Node | null): void {
  if (Guard.isElementNode(node)) {
    // set document element node
    if (Guard.isDocumentNode(parent)) {
      parent._documentElement = node
    }
    // mark that the document has namespaces
    if (!node._nodeDocument._hasNamespaces && (node._namespace !== null ||
      node._namespacePrefix !== null)) {
      node._nodeDocument._hasNamespaces = true
    }
  }

  node._parent = parent
  parent._childCount++
  dom._treeVersion++
  const prev = (child ? child._previousSibling : parent._lastChild)
  node._previousSibling = prev
  node._nextSibling = child
  if (prev) prev._nextSibling = node; else parent._firstChild = node
  if (child) child._previousSibling = node; else parent._lastChild = node
}

/**
 * Runs insert steps 7.4 to 7.7 for a node just added to parent’s children.
 */
function runInsertSteps(node: Node, parent: Node): void {
  if (dom.features.slots) {
    /**
     * 7.4. If parent is a shadow host whose shadow root’s slot assignment is
     * "named" and node is a slottable, then assign a slot for node.
     */
    if ((parent as Element)._shadowRoot !== null && Guard.isSlotable(node)) {
      shadowTree_assignASlot(node)
    }

    /**
     * 7.5. If parent’s root is a shadow root, and parent is a slot whose
     * assigned nodes is the empty list, then run signal a slot change for
     * parent.
     */
    // node is now a child of parent, so they share a root
    const root = tree_rootNode(parent)
    if (Guard.isShadowRoot(root) &&
      Guard.isSlot(parent) && isEmpty(parent._assignedNodes)) {
      shadowTree_signalASlotChange(parent)
    }

    /**
     * 7.6. Run assign slottables for a tree with node’s root.
     * Slots outside a shadow tree never get slottables, so only a shadow
     * tree needs the walk; elsewhere it would scan the whole tree per insert.
     */
    if (Guard.isShadowRoot(root)) shadowTree_assignSlotablesForATree(root)
  }

  if (!dom.features.customElements && !dom.features.steps) return

  /**
   * 7.7. For each shadow-including inclusive descendant inclusiveDescendant
   * of node, in shadow-including tree order:
   */
  let inclusiveDescendant = tree_getFirstDescendantNode(node, true, true)
  while (inclusiveDescendant !== null) {
    /**
     * 7.7.1. If inclusiveDescendant is connected and is an element:
     * 7.7.1.2. If inclusiveDescendant is custom, then enqueue a custom element
     * callback reaction with inclusiveDescendant, callback name
     * "connectedCallback", and « ».
     * 7.7.1.3. Otherwise, try to upgrade inclusiveDescendant.
     */
    if (dom.features.customElements) {
      if (Guard.isElementNode(inclusiveDescendant) &&
        shadowTree_isConnected(inclusiveDescendant)) {
        if (Guard.isCustomElementNode(inclusiveDescendant)) {
          customElement_enqueueACustomElementCallbackReaction(
            inclusiveDescendant, "connectedCallback", [])
        } else {
          customElement_tryToUpgrade(inclusiveDescendant)
        }
      }
    }

    /**
     * 7.7.3. Run the insertion steps with inclusiveDescendant.
     */
    if (dom.features.steps) {
      dom_runInsertionSteps(inclusiveDescendant)
    }

    inclusiveDescendant = tree_getNextDescendantNode(node, inclusiveDescendant, true, true)
  }
}

/**
 * Appends a node to the children of a parent node.
 *
 * @param node - a node
 * @param parent - the parent to receive node
 */
export function mutation_append(node: Node, parent: Node): Node {
  /**
   * To append a node to a parent, pre-insert node into parent before null.
   */
  return mutation_preInsert(node, parent, null)
}

/**
 * Moves a node into a new parent before the given child node, preserving
 * its state.
 *
 * @param node - node to move
 * @param newParent - parent node to receive node
 * @param child - child node to move node before
 */
export function mutation_move(node: Node, newParent: Node, child: Node | null): void {
  /**
   * 1. If newParent’s shadow-including root is not the same as node’s
   * shadow-including root, then throw a "HierarchyRequestError" DOMException.
   */
  if (tree_rootNode(newParent, true) !== tree_rootNode(node, true))
    throw new HierarchyRequestError(`The node to be moved must be in the same tree as the new parent. Node is ${node.nodeName}, parent node is ${newParent.nodeName}.`)

  /**
   * 2. If node is a host-including inclusive ancestor of newParent, then
   * throw a "HierarchyRequestError" DOMException.
   */
  if (tree_isHostIncludingAncestorOf(newParent, node, true))
    throw new HierarchyRequestError(`The node to be moved cannot be an inclusive ancestor of parent node. Node is ${node.nodeName}, parent node is ${newParent.nodeName}.`)

  /**
   * 3. If child is non-null and its parent is not newParent, then throw a
   * "NotFoundError" DOMException.
   */
  if (child !== null && child._parent !== newParent)
    throw new NotFoundError(`The reference child node cannot be found under parent node. Child node is ${child.nodeName}, parent node is ${newParent.nodeName}.`)

  /**
   * 4. If node is not an Element or a CharacterData node, then throw a
   * "HierarchyRequestError" DOMException.
   */
  if (!Guard.isElementNode(node) && !Guard.isCharacterDataNode(node))
    throw new HierarchyRequestError(`Only element and character data nodes can be moved. Node is ${node.nodeName}.`)

  /**
   * 5. If node is a Text node and newParent is a document, then throw a
   * "HierarchyRequestError" DOMException.
   */
  if (Guard.isTextNode(node) && Guard.isDocumentNode(newParent))
    throw new HierarchyRequestError(`Cannot move a text node under a document node. Node is ${node.nodeName}.`)

  /**
   * 6. If newParent is a document, node is an Element node, and either
   * newParent has an element child, child is a doctype, or child is non-null
   * and a doctype is following child then throw a "HierarchyRequestError"
   * DOMException.
   */
  if (Guard.isDocumentNode(newParent) && Guard.isElementNode(node)) {
    if (newParent._documentElement !== null)
      throw new HierarchyRequestError(`The document node already has a document element node.`)
    if (child !== null) {
      for (let sibling: Node | null = child; sibling; sibling = sibling._nextSibling) {
        if (sibling._nodeType === NodeType.DocumentType)
          throw new HierarchyRequestError(`Cannot move an element node before a document type node.`)
      }
    }
  }

  /**
   * 7. Let oldParent be node’s parent.
   * 8. Assert: oldParent is non-null.
   * 9. Run the live range pre-remove steps, given node.
   * 10. For each NodeIterator object iterator whose root’s node document is
   * node’s node document: run the NodeIterator pre-remove steps given node
   * and iterator.
   * 11. Let oldPreviousSibling be node’s previous sibling.
   * 12. Let oldNextSibling be node’s next sibling.
   * 13. Remove node from oldParent’s children.
   * 14-16. Update slot assignments.
   * 17. Add transient registered observers given node and oldParent.
   */
  const oldParent = node._parent as Node
  const oldPreviousSibling = node._previousSibling
  const oldNextSibling = node._nextSibling
  detachChild(node, oldParent)

  /**
   * 18. If child is non-null:
   * 18.1. For each live range whose start node is newParent and start offset
   * is greater than child’s index: increase its start offset by 1.
   * 18.2. For each live range whose end node is newParent and end offset is
   * greater than child’s index: increase its end offset by 1.
   */
  if (child !== null && dom.rangeList.size !== 0) {
    const index = tree_index(child)
    for (const range of dom.rangeList) {
      if (range._start[0] === newParent && range._start[1] > index) {
        range._start[1]++
      }
      if (range._end[0] === newParent && range._end[1] > index) {
        range._end[1]++
      }
    }
  }

  /**
   * 19. Let newPreviousSibling be child’s previous sibling if child is
   * non-null, and newParent’s last child otherwise.
   * 20. If child is null, then append node to newParent’s children.
   * 21. Otherwise, insert node into newParent’s children before child’s
   * index.
   */
  const newPreviousSibling = child !== null ? child._previousSibling : newParent._lastChild
  linkChild(node, newParent, child)

  if (dom.features.slots) {
    /**
     * 22. If newParent is a shadow host whose shadow root’s slot assignment
     * is "named" and node is a slottable, then assign a slot for node.
     * 23. If newParent’s root is a shadow root, and newParent is a slot whose
     * assigned nodes is empty, then run signal a slot change for newParent.
     * 24. Run assign slottables for a tree with node’s root.
     */
    if ((newParent as Element)._shadowRoot !== null && Guard.isSlotable(node)) {
      shadowTree_assignASlot(node)
    }
    const root = tree_rootNode(newParent)
    if (Guard.isShadowRoot(root) &&
      Guard.isSlot(newParent) && isEmpty(newParent._assignedNodes)) {
      shadowTree_signalASlotChange(newParent)
    }
    // only a shadow tree can have slots with slottables, see runInsertSteps
    if (Guard.isShadowRoot(root)) shadowTree_assignSlotablesForATree(root)
  }

  /**
   * 25. For each shadow-including inclusive descendant inclusiveDescendant
   * of node, in shadow-including tree order:
   * 25.1. Let isSubtreeRoot be true if inclusiveDescendant is node;
   * otherwise false.
   * 25.2. If inclusiveDescendant is custom and newParent is connected, then
   * enqueue a custom element callback reaction with inclusiveDescendant,
   * callback name "connectedMoveCallback", and « ».
   * 25.3. Run the moving steps with inclusiveDescendant, isSubtreeRoot, and
   * oldParent. No moving steps are defined for XML documents.
   */
  if (dom.features.customElements && shadowTree_isConnected(newParent)) {
    let inclusiveDescendant = tree_getFirstDescendantNode(node, true, true)
    while (inclusiveDescendant !== null) {
      if (Guard.isCustomElementNode(inclusiveDescendant)) {
        customElement_enqueueACustomElementCallbackReaction(
          inclusiveDescendant, "connectedMoveCallback", [])
      }
      inclusiveDescendant = tree_getNextDescendantNode(node, inclusiveDescendant, true, true)
    }
  }

  /**
   * 26. Queue a tree mutation record for oldParent with « », « node »,
   * oldPreviousSibling, and oldNextSibling.
   * 27. Queue a tree mutation record for newParent with « node », « »,
   * newPreviousSibling, and child.
   */
  if (dom.features.mutationObservers) {
    observer_queueTreeMutationRecord(oldParent, [], [node],
      oldPreviousSibling, oldNextSibling)
    observer_queueTreeMutationRecord(newParent, [node], [],
      newPreviousSibling, child)
  }
}

/**
 * Replaces a node with another node.
 *
 * @param child - child node to remove
 * @param node - node to insert
 * @param parent - parent node to receive node
 */
export function mutation_replace(child: Node, node: Node,
  parent: Node): Node {

  /**
   * 1. Ensure pre-insert validity given node, parent, child, and « child ».
   */
  mutation_ensurePreInsertionValidity(node, parent, child, [child])

  /**
   * 2. Let referenceChild be child’s next sibling.
   * 3. If referenceChild is node, then set referenceChild to node’s next
   * sibling.
   * 4. Let previousSibling be child’s previous sibling.
   * 5. Let removedNodes be the empty set.
   */
  let referenceChild = child._nextSibling
  if (referenceChild === node) referenceChild = node._nextSibling
  const previousSibling = child._previousSibling
  const removedNodes: Node[] = []

  /**
   * 6. Adopt node into parent’s node document.
   */
  document_adopt(node, parent._nodeDocument)

  /**
   * 7. If child’s parent is non-null:
   * 7.1. Set removedNodes to « child ».
   * 7.2. Remove child with suppressObservers set to true.
   */
  if (child._parent !== null) {
    removedNodes.push(child)
    mutation_remove(child, child._parent, true)
  }

  /**
   * 8. Let nodes be node’s children if node is a DocumentFragment node;
   * otherwise « node ».
   */
  const nodes = node._nodeType === NodeType.DocumentFragment ?
    tree_childNodes(node) : [node]

  /**
   * 9. Insert node into parent before referenceChild with suppressObservers
   * set to true.
   */
  mutation_insert(node, parent, referenceChild, true)

  /**
   * 10. Queue a tree mutation record for parent with nodes, removedNodes,
   * previousSibling, and referenceChild.
   */
  if (dom.features.mutationObservers) {
    observer_queueTreeMutationRecord(parent, nodes, removedNodes,
      previousSibling, referenceChild)
  }

  /**
   * 11. Return child.
   */
  return child
}

/**
 * Replaces all nodes of a parent with the given node.
 *
 * @param node - node to insert
 * @param parent - parent node to receive node
 */
export function mutation_replaceAll(node: Node | null, parent: Node): void {
  /**
   * 1. Let removedNodes be parent’s children.
   * 2. Let addedNodes be the empty set.
   * 3. If node is a DocumentFragment node, then set addedNodes to node’s
   * children.
   * 4. Otherwise, if node is non-null, set addedNodes to « node ».
   */
  const removedNodes: Node[] = tree_childNodes(parent)
  let addedNodes: Node[] = []
  if (node && node._nodeType === NodeType.DocumentFragment) {
    addedNodes = tree_childNodes(node)
  } else if (node !== null) {
    addedNodes.push(node)
  }

  /**
   * 5. Remove all parent’s children, in tree order, with suppressObservers
   * set to true.
   * 6. If node is non-null, then insert node into parent before null with
   * suppressObservers set to true.
   */
  for (const childNode of removedNodes) {
    mutation_remove(childNode, parent, true)
  }
  if (node !== null) {
    mutation_insert(node, parent, null, true)
  }

  /**
   * 7. If either addedNodes or removedNodes is not empty, then queue a tree
   * mutation record for parent with addedNodes, removedNodes, null, and null.
   */
  if (dom.features.mutationObservers &&
    (addedNodes.length !== 0 || removedNodes.length !== 0)) {
    observer_queueTreeMutationRecord(parent, addedNodes, removedNodes,
      null, null)
  }
}

/**
 * Ensures pre-removal validity of a child node from a parent, then
 * removes it.
 *
 * @param child - child node to remove
 * @param parent - parent node
 */
export function mutation_preRemove(child: Node, parent: Node): Node {
  /**
   * 1. If child’s parent is not parent, then throw a "NotFoundError"
   * DOMException.
   * 2. Remove child.
   * 3. Return child.
   */
  if (child._parent !== parent)
    throw new NotFoundError(`The child node cannot be found under parent node. Child node is ${child.nodeName}, parent node is ${parent.nodeName}.`)

  mutation_remove(child, parent)

  return child
}

/**
 * Removes a child node from its parent.
 *
 * @param node - node to remove
 * @param parent - parent node
 * @param suppressObservers - whether to notify observers
 */
export function mutation_remove(node: Node, parent: Node, suppressObservers?: boolean): void {
  /**
   * 1. Let parent be node’s parent.
   * 2. Assert: parent is non-null.
   * 3-10. Run the live range and NodeIterator pre-remove steps, remove node
   * from parent’s children and update slot assignments.
   */
  const oldPreviousSibling = node._previousSibling
  const oldNextSibling = node._nextSibling
  detachChild(node, parent)

  /**
   * 11. Let isParentConnected be parent’s connected.
   * 12. If node is custom and isParentConnected is true, then enqueue a
   * custom element callback reaction with node, callback name
   * "disconnectedCallback", and « ».
   * 13. Run the removing steps with node, true, and parent.
   * 14. For each shadow-including descendant descendant of node, in
   * shadow-including tree order:
   * 14.1. If descendant is custom and isParentConnected is true, then enqueue
   * a custom element callback reaction with descendant, callback name
   * "disconnectedCallback", and « ».
   * 14.2. Run the removing steps with descendant, false, and parent.
   */
  if (dom.features.customElements || dom.features.steps) {
    const isParentConnected = dom.features.customElements && shadowTree_isConnected(parent)
    let descendant = tree_getFirstDescendantNode(node, true, true)
    while (descendant !== null) {
      if (isParentConnected && Guard.isCustomElementNode(descendant)) {
        customElement_enqueueACustomElementCallbackReaction(
          descendant, "disconnectedCallback", [])
      }
      if (dom.features.steps) {
        dom_runRemovingSteps(descendant, descendant === node, parent)
      }
      descendant = tree_getNextDescendantNode(node, descendant, true, true)
    }
  }

  /**
   * 15. Add transient registered observers given node and parent.
   * 16. If suppressObservers is false, then queue a tree mutation record for
   * parent with « », « node », oldPreviousSibling, and oldNextSibling.
   * 17. Run the children changed steps for parent.
   */
  if (dom.features.mutationObservers) {
    observer_addTransientRegisteredObservers(node, parent)
    if (!suppressObservers) {
      observer_queueTreeMutationRecord(parent, [], [node],
        oldPreviousSibling, oldNextSibling)
    }
  }
  if (dom.features.steps) {
    dom_runChildrenChangedSteps(parent)
  }
}

/**
 * Runs the steps shared by remove and move to take node out of parent’s
 * children: the live range and NodeIterator pre-remove steps, the removal
 * itself and slot assignment updates.
 */
function detachChild(node: Node, parent: Node): void {
  /**
   * Run the live range pre-remove steps, given node.
   */
  if (dom.rangeList.size !== 0) {
    range_preRemove(node, parent)
  }

  /**
   * For each NodeIterator object iterator whose root’s node document is
   * node’s node document: run the NodeIterator pre-remove steps given node
   * and iterator.
   */
  if (dom.features.steps) {
    for (const iterator of nodeIterator_iteratorList()) {
      if (iterator._root._nodeDocument === node._nodeDocument) {
        dom_runNodeIteratorPreRemovingSteps(iterator, node)
      }
    }
  }

  // set document element node
  if (Guard.isDocumentNode(parent) && Guard.isElementNode(node)) {
    parent._documentElement = null
  }

  /**
   * Remove node from its parent’s children.
   */
  node._parent = null
  parent._childCount--
  dom._treeVersion++

  const prev = node._previousSibling
  const next = node._nextSibling
  node._previousSibling = null
  node._nextSibling = null
  if (prev) prev._nextSibling = next; else parent._firstChild = next
  if (next) next._previousSibling = prev; else parent._lastChild = prev

  if (dom.features.slots) {
    /**
     * If node is assigned, then run assign slottables for node’s assigned
     * slot.
     */
    if (Guard.isSlotable(node) && node._assignedSlot !== null && shadowTree_isAssigned(node)) {
      shadowTree_assignSlotables(node._assignedSlot)
    }

    /**
     * If parent’s root is a shadow root, and parent is a slot whose assigned
     * nodes is the empty list, then run signal a slot change for parent.
     */
    const root = tree_rootNode(parent)
    if (Guard.isShadowRoot(root) &&
      Guard.isSlot(parent) && isEmpty(parent._assignedNodes)) {
      shadowTree_signalASlotChange(parent)
    }

    /**
     * If node has an inclusive descendant that is a slot, then:
     * - Run assign slottables for a tree with parent’s root.
     * - Run assign slottables for a tree with node.
     */
    const descendant = tree_getFirstDescendantNode(node, true, false, (e) => Guard.isSlot(e))
    if (descendant !== null) {
      shadowTree_assignSlotablesForATree(root)
      shadowTree_assignSlotablesForATree(node)
    }
  }
}

/**
 * Runs the live range pre-remove steps for node.
 *
 * @param node - node about to be removed
 * @param parent - node’s parent
 */
function range_preRemove(node: Node, parent: Node): void {
  /**
   * 1. Let parent be node’s parent.
   * 2. Assert: parent is non-null.
   * 3. Let index be node’s index.
   * 4. For each live range whose start node is an inclusive descendant of
   * node, set its start to (parent, index).
   * 5. For each live range whose end node is an inclusive descendant of
   * node, set its end to (parent, index).
   * 6. For each live range whose start node is parent and start offset is
   * greater than index, decrease its start offset by 1.
   * 7. For each live range whose end node is parent and end offset is greater
   * than index, decrease its end offset by 1.
   */
  const index = tree_index(node)
  for (const range of dom.rangeList) {
    if (tree_isDescendantOf(node, range._start[0], true)) {
      range._start = [parent, index]
    } else if (range._start[0] === parent && range._start[1] > index) {
      range._start[1]--
    }
    if (tree_isDescendantOf(node, range._end[0], true)) {
      range._end = [parent, index]
    } else if (range._end[0] === parent && range._end[1] > index) {
      range._end[1]--
    }
  }
}
