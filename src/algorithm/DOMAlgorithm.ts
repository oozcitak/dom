import { dom } from "../dom/DOMImpl"
import { Node, Element, NodeIterator, Slot, Document, Event } from "../dom/interfaces"
import { tree_rootNode } from "./TreeAlgorithm"
import { nodeIterator_preRemove } from "./NodeIteratorAlgorithm"
import { Guard } from "../util"
import {
  shadowTree_assignSlotablesForATree, shadowTree_isAssigned,
  shadowTree_assignSlotables, shadowTree_assignASlot
} from "./ShadowTreeAlgorithm"

const supportedTokens = new Map()

/**
 * Runs removing steps for node.
 *
 * @param removedNode - removed node
 * @param isSubtreeRoot - whether removedNode is the root of the removed subtree
 * @param oldAncestor - old parent of the removed subtree
 */
export function dom_runRemovingSteps(removedNode: Node, isSubtreeRoot: boolean,
  oldAncestor: Node): void {
  // No steps defined
}

/**
 * Runs cloning steps for node.
 * 
 * @param copy - node clone
 * @param node - node
 * @param document - document to own the cloned node
 * @param cloneChildrenFlag - whether child nodes are cloned
 */
export function dom_runCloningSteps(copy: Node, node: Node, document: Document,
  cloneChildrenFlag: boolean): void {
  // No steps defined
}

/**
 * Runs adopting steps for node.
 * 
 * @param node - node
 * @param oldDocument - old document
 */
export function dom_runAdoptingSteps(node: Node, oldDocument: Document): void {
  // No steps defined
}

/**
 * Runs attribute change steps for an element node.
 * 
 * @param element - element node owning the attribute
 * @param localName - attribute's local name
 * @param oldValue - attribute's old value
 * @param value - attribute's new value
 * @param namespace - attribute's namespace
 */
export function dom_runAttributeChangeSteps(element: Element, localName: string,
  oldValue: string | null, value: string | null,
  namespace: string | null): void {

  // run default steps
  if (dom.features.slots) {
    updateASlotablesName.call(element, element, localName, oldValue, value, namespace)
    updateASlotsName.call(element, element, localName, oldValue, value, namespace)
  }
  updateAnElementID.call(element, element, localName, value, namespace)

  // run custom steps
  for (const step of element.__attributeChangeSteps || []) {
    step.call(element, element, localName, oldValue, value, namespace)
  }
}

/**
 * Runs insertion steps for a node.
 * 
 * @param insertedNode - inserted node
 */
export function dom_runInsertionSteps(insertedNode: Node): void {
  // No steps defined
}

/**
 * Runs pre-removing steps for a node iterator and node.
 * 
 * @param nodeIterator - a node iterator
 * @param toBeRemoved - node to be removed
 */
export function dom_runNodeIteratorPreRemovingSteps(nodeIterator: NodeIterator,
  toBeRemoved: Node): void {
  nodeIterator_preRemove(nodeIterator, toBeRemoved)
}

/**
 * Determines if there are any supported tokens defined for the given 
 * attribute name.
 * 
 * @param attributeName - an attribute name
 */
export function dom_hasSupportedTokens(attributeName: string): boolean {
  return supportedTokens.has(attributeName)
}

/**
 * Returns the set of supported tokens defined for the given attribute name.
 * 
 * @param attributeName - an attribute name
 */
export function dom_getSupportedTokens(attributeName: string): Set<string> {
  return supportedTokens.get(attributeName) || new Set()
}

/**
 * Runs event construction steps.
 * 
 * @param event - an event
 */
export function dom_runEventConstructingSteps(event: Event): void {
  // No steps defined
}

/**
 * Runs children changed steps for a parent node.
 *
 * @param parent - parent node whose children changed
 */
export function dom_runChildrenChangedSteps(parent: Node): void {
  // No steps defined
}

/**
 * Defines attribute change steps to update a slot’s name.
 */
function updateASlotsName(element: Element, localName: string,
  oldValue: string | null, value: string | null, namespace: string | null): void {
  /**
   * 1. If element is a slot, localName is name, and namespace is null, then:
   * 1.1. If value is oldValue, then return.
   * 1.2. If value is null and oldValue is the empty string, then return.
   * 1.3. If value is the empty string and oldValue is null, then return.
   * 1.4. If value is null or the empty string, then set element’s name to the
   * empty string.
   * 1.5. Otherwise, set element’s name to value.
   * 1.6. Run assign slotables for a tree with element’s root.
   */
  if (Guard.isSlot(element) && localName === "name" && namespace === null) {
    if (value === oldValue) return
    if (value === null && oldValue === '') return
    if (value === '' && oldValue === null) return

    if ((value === null || value === '')) {
      element._name = ''
    } else {
      element._name = value
    }

    shadowTree_assignSlotablesForATree(tree_rootNode(element))
  }
}

/**
 * Defines attribute change steps to update a slotable’s name.
 */
function updateASlotablesName(element: Element, localName: string,
  oldValue: string | null, value: string | null, namespace: string | null): void {
  /**
   * 1. If localName is slot and namespace is null, then:
   * 1.1. If value is oldValue, then return.
   * 1.2. If value is null and oldValue is the empty string, then return.
   * 1.3. If value is the empty string and oldValue is null, then return.
   * 1.4. If value is null or the empty string, then set element’s name to 
   * the empty string.
   * 1.5. Otherwise, set element’s name to value.
   * 1.6. If element is assigned, then run assign slotables for element’s 
   * assigned slot.
   * 1.7. Run assign a slot for element.
   */
  if (Guard.isSlotable(element) && localName === "slot" && namespace === null) {
    if (value === oldValue) return
    if (value === null && oldValue === '') return
    if (value === '' && oldValue === null) return

    if ((value === null || value === '')) {
      element._name = ''
    } else {
      element._name = value
    }

    if (shadowTree_isAssigned(element)) {
      shadowTree_assignSlotables(element._assignedSlot as Slot)
    }

    shadowTree_assignASlot(element)
  }
}

/**
 * Defines attribute change steps to update an element's ID.
 */
function updateAnElementID(element: Element, localName: string,
  value: string | null, namespace: string | null): void {
  /**
   * 1. If localName is id, namespace is null, and value is null or the empty
   * string, then unset element’s ID.
   * 2. Otherwise, if localName is id, namespace is null, then set element’s
   * ID to value.
   */
  if (localName === "id" && namespace === null) {
    if (!value)
      element._uniqueIdentifier = undefined
    else
      element._uniqueIdentifier = value
  }
}
