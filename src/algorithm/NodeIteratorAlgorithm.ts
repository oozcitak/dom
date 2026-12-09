import { dom } from "../dom/DOMImpl"
import { FilterResult, Node, NodeIterator } from "../dom/interfaces"
import { FixedSizeSet } from "@oozcitak/util"
import { traversal_filter } from "./TraversalAlgorithm"
import {
  tree_getFollowingNode, tree_getPrecedingNode, tree_isAncestorOf, tree_isDescendantOf
} from "./TreeAlgorithm"

/**
 * Returns the next or previous node in the subtree, or `null` if
 * there are none.
 *
 * @param iterator - the `NodeIterator` instance
 * @param forward- `true` to return the next node, or `false` to
 * return the previous node.
 */
export function nodeIterator_traverse(iterator: NodeIterator, forward: boolean): Node | null {
  /**
   * 1. Set iterator’s candidate reference to iterator’s reference.
   * 2. Let result be null.
   */
  iterator._candidateReference = [iterator._reference, iterator._pointerBeforeReference]
  let result: Node | null = null

  try {
    /**
     * 3. While true:
     */
    while (true) {
      const [candidate, pointerBefore] = iterator._candidateReference as [Node, boolean]
      if (forward) {
        /**
         * 3.1. If type is "next":
         * 3.1.1. If candidate reference’s pointer before is false: let
         * following be the first node following candidate reference’s node in
         * iterator’s iterator collection. If there is no such node, then
         * break. Set candidate reference to (following, false).
         * 3.1.2. Otherwise, set candidate reference to (its node, false).
         */
        if (!pointerBefore) {
          const following = tree_getFollowingNode(iterator._root, candidate)
          if (following === null) break
          iterator._candidateReference = [following, false]
        } else {
          iterator._candidateReference = [candidate, false]
        }
      } else {
        /**
         * 3.2. Otherwise:
         * 3.2.1. If candidate reference’s pointer before is true: let
         * preceding be the first node preceding candidate reference’s node in
         * iterator’s iterator collection. If there is no such node, then
         * break. Set candidate reference to (preceding, true).
         * 3.2.2. Otherwise, set candidate reference to (its node, true).
         */
        if (pointerBefore) {
          const preceding = tree_getPrecedingNode(iterator._root, candidate)
          if (preceding === null) break
          iterator._candidateReference = [preceding, true]
        } else {
          iterator._candidateReference = [candidate, true]
        }
      }

      /**
       * 3.3. Let node be iterator’s candidate reference’s node.
       * 3.4. Let filterResult be the result of filtering node within
       * iterator. If this throws an exception, then set candidate reference
       * to null and rethrow that exception.
       * 3.5. If filterResult is FILTER_ACCEPT: set iterator’s reference to
       * iterator’s candidate reference, set result to node, and break.
       */
      const node = iterator._candidateReference[0]
      if (traversal_filter(iterator, node) === FilterResult.Accept) {
        [iterator._reference, iterator._pointerBeforeReference] =
          iterator._candidateReference as [Node, boolean]
        result = node
        break
      }
    }
  } finally {
    /**
     * 4. Set iterator’s candidate reference to null.
     */
    iterator._candidateReference = null
  }

  /**
   * 5. Return result.
   */
  return result
}

/**
 * Runs the NodeIterator pre-remove steps.
 *
 * @param nodeIterator - a node iterator
 * @param toBeRemovedNode - node about to be removed
 */
export function nodeIterator_preRemove(nodeIterator: NodeIterator, toBeRemovedNode: Node): void {
  /**
   * 1. Set nodeIterator’s reference to the result of adjusting a node pointer
   * given nodeIterator’s reference, nodeIterator, and toBeRemovedNode.
   * 2. If nodeIterator’s candidate reference is non-null, then set it to the
   * result of adjusting a node pointer given nodeIterator’s candidate
   * reference, nodeIterator, and toBeRemovedNode.
   */
  [nodeIterator._reference, nodeIterator._pointerBeforeReference] =
    nodeIterator_adjustANodePointer([nodeIterator._reference,
      nodeIterator._pointerBeforeReference], nodeIterator, toBeRemovedNode)
  if (nodeIterator._candidateReference !== null) {
    nodeIterator._candidateReference = nodeIterator_adjustANodePointer(
      nodeIterator._candidateReference, nodeIterator, toBeRemovedNode)
  }
}

/**
 * Adjusts a node pointer for a node about to be removed.
 *
 * @param nodePointer - a node pointer
 * @param nodeIterator - a node iterator
 * @param toBeRemovedNode - node about to be removed
 */
function nodeIterator_adjustANodePointer(nodePointer: [Node, boolean],
  nodeIterator: NodeIterator, toBeRemovedNode: Node): [Node, boolean] {
  /**
   * 1. If toBeRemovedNode is not an inclusive ancestor of nodePointer’s node,
   * or toBeRemovedNode is an inclusive ancestor of nodeIterator’s root, then
   * return nodePointer.
   */
  const [node, pointerBefore] = nodePointer
  if (!tree_isAncestorOf(node, toBeRemovedNode, true) ||
    tree_isAncestorOf(nodeIterator._root, toBeRemovedNode, true)) {
    return nodePointer
  }

  /**
   * 2. If nodePointer’s pointer before is true:
   * 2.1. Let next be toBeRemovedNode’s first following node that is an
   * inclusive descendant of nodeIterator’s root and is not an inclusive
   * descendant of toBeRemovedNode, if there is such a node; otherwise null.
   * 2.2. If next is non-null, then return (next, true).
   */
  if (pointerBefore) {
    let next = tree_getFollowingNode(nodeIterator._root, toBeRemovedNode)
    while (next !== null && tree_isDescendantOf(toBeRemovedNode, next, true)) {
      next = tree_getFollowingNode(nodeIterator._root, next)
    }
    if (next !== null) return [next, true]
  }

  /**
   * 3. Let newNode be toBeRemovedNode’s parent, if toBeRemovedNode’s previous
   * sibling is null; otherwise the inclusive descendant of toBeRemovedNode’s
   * previous sibling that appears last in tree order.
   * 4. Return (newNode, false).
   */
  let newNode = toBeRemovedNode._previousSibling
  if (newNode === null) {
    newNode = toBeRemovedNode._parent as Node
  } else {
    while (newNode._lastChild !== null) newNode = newNode._lastChild
  }
  return [newNode, false]
}

/**
 * Gets the global iterator list.
 */
export function nodeIterator_iteratorList(): FixedSizeSet<NodeIterator> {
  return dom.window._iteratorList
}
