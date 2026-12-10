import { dom } from "../dom/DOMImpl"
import { MutationRecord, MutationObserver, Node } from "../dom/interfaces"
import { Guard } from "../util"
import { list as infraList, set as infraSet } from "@oozcitak/infra"
import { create_mutationRecord, create_nodeListStatic } from "./CreateAlgorithm"
import { tree_getFirstAncestorNode, tree_getNextAncestorNode } from "./TreeAlgorithm"
import { event_fireAnEvent } from "./EventAlgorithm"

/**
 * Queues a mutation observer microtask to the surrounding agent’s mutation
 * observers.
 */
export function observer_queueAMutationObserverMicrotask(): void {
  /**
   * 1. If the surrounding agent’s mutation observer microtask queued is true,
   * then return.
   * 2. Set the surrounding agent’s mutation observer microtask queued to true.
   * 3. Queue a microtask to notify mutation observers.
   */
  const window = dom.window

  if (window._mutationObserverMicrotaskQueued) return
  window._mutationObserverMicrotaskQueued = true
  Promise.resolve().then(() => { observer_notifyMutationObservers() })
}

/**
 * Notifies the surrounding agent’s mutation observers.
 */
export function observer_notifyMutationObservers(): void {
  /**
   * 1. Set the surrounding agent’s mutation observer microtask queued to false.
   * 2. Let notifySet be a clone of the surrounding agent’s mutation observers.
   * 3. Let signalSet be a clone of the surrounding agent’s signal slots.
   * 4. Empty the surrounding agent’s signal slots.
   */
  /**
   * 1. Set the surrounding agent’s mutation observer microtask queued to false.
   * 2. Let notifyList be the result of sorting the surrounding agent’s pending
   * mutation observers in ascending order of creation index.
   * 3. Empty the surrounding agent’s pending mutation observers.
   * 4. Let signalSet be a clone of the surrounding agent’s signal slots.
   * 5. Empty the surrounding agent’s signal slots.
   */
  const window = dom.window

  window._mutationObserverMicrotaskQueued = false
  const notifyList = Array.from(window._pendingMutationObservers)
    .sort((a, b) => a._creationIndex - b._creationIndex)
  infraSet.empty(window._pendingMutationObservers)
  const signalSet = infraSet.clone(window._signalSlots)
  infraSet.empty(window._signalSlots)
  /**
   * 6. For each mo of notifyList:
   */
  for (const mo of notifyList) {
    /**
     * 6.1. Let records be a clone of mo’s record queue.
     * 6.2. Empty mo’s record queue.
     * 6.3. Remove transient registered observers for mo.
     */
    const records = infraList.clone(mo._recordQueue)
    infraList.empty(mo._recordQueue)
    observer_removeTransientRegisteredObservers(mo)
    /**
     * 6.4. If records is not empty, then invoke mo’s callback with « records, 
     * mo », and mo. If this throws an exception, then report the exception.
     */
    if (!infraList.isEmpty(records)) {
      try {
        mo._callback.call(mo, records, mo)
      } catch {
        // TODO: Report the exception
      }
    }
  }
  /**
   * 7. For each slot of signalSet, fire an event named slotchange, with its 
   * bubbles attribute set to true, at slot.
   */
  if (dom.features.slots) {
    for (const slot of signalSet) {
      event_fireAnEvent("slotchange", slot, undefined, { bubbles: true })
    }
  }
}

/**
 * Queues a mutation record of the given type for target.
 * 
 * @param type - mutation record type
 * @param target - target node
 * @param name - name before mutation
 * @param namespace - namespace before mutation
 * @param oldValue - attribute value before mutation
 * @param addedNodes - a list od added nodes
 * @param removedNodes - a list of removed nodes
 * @param previousSibling - previous sibling of target before mutation
 * @param nextSibling - next sibling of target before mutation
 */
export function observer_queueMutationRecord(type: "attributes" | "characterData" | "childList",
  target: Node, name: string | null,
  namespace: string | null, oldValue: string | null,
  addedNodes: Node[], removedNodes: Node[],
  previousSibling: Node | null, nextSibling: Node | null): void {

  // transient observers only exist below a registered one, so none can be interested
  if (!dom._hasObservers) return

  /**
   * 1. Let interestedObservers be an empty map.
   * 2. Let nodes be the inclusive ancestors of target.
   * 3. For each node in nodes, and then for each registered of node’s 
   * registered observer list:
   */
  const interestedObservers = new Map<MutationObserver, string | null>()
  let node = tree_getFirstAncestorNode(target, true)
  while (node !== null) {
    for (let i = 0; i < node._registeredObserverList.length; i++) {
      const registered = node._registeredObserverList[i]
      /**
       * 3.1. Let options be registered’s options.
       * 3.2. If none of the following are true
       * - node is not target and options’s subtree is false
       * - type is "attributes" and options’s attributes is not true
       * - type is "attributes", options’s attributeFilter is present, and 
       * options’s attributeFilter does not contain name or namespace is 
       * non-null
       * - type is "characterData" and options’s characterData is not true
       * - type is "childList" and options’s childList is false
       */
      const options = registered.options

      if (node !== target && !options.subtree) continue
      if (type === "attributes" && !options.attributes) continue
      if (type === "attributes" && options.attributeFilter &&
        (!options.attributeFilter.includes(name || '') || namespace !== null)) continue
      if (type === "characterData" && !options.characterData) continue
      if (type === "childList" && !options.childList) continue

      /**
       * then:
       * 3.2.1. Let mo be registered’s observer.
       * 3.2.2. If interestedObservers[mo] does not exist, then set
       * interestedObservers[mo] to null.
       * 3.2.3. If either type is "attributes" and options’s attributeOldValue 
       * is true, or type is "characterData" and options’s 
       * characterDataOldValue is true, then set interestedObservers[mo] 
       * to oldValue.
       */
      const mo = registered.observer
      if (!interestedObservers.has(mo)) {
        interestedObservers.set(mo, null)
      }
      if ((type === "attributes" && options.attributeOldValue) ||
        (type === "characterData" && options.characterDataOldValue)) {
        interestedObservers.set(mo, oldValue)
      }
    }
    node = tree_getNextAncestorNode(target, node, true)
  }

  /**
   * 4. If interestedObservers is empty, then return.
   */
  if (interestedObservers.size === 0) return

  /**
   * 5. For each observer → mappedOldValue of interestedObservers:
   */
  for (const [observer, mappedOldValue] of interestedObservers) {
    /**
     * 5.1. Let record be a new MutationRecord object with its type set to 
     * type, target set to target, attributeName set to name, 
     * attributeNamespace set to namespace, oldValue set to mappedOldValue,
     * addedNodes set to addedNodes, removedNodes set to removedNodes, 
     * previousSibling set to previousSibling, and nextSibling set to 
     * nextSibling.
     * 5.2. Enqueue record to observer’s record queue.
     * 5.3. Append observer to the surrounding agent’s pending mutation
     * observers.
     */
    const record = create_mutationRecord(type, target,
      create_nodeListStatic(target, addedNodes),
      create_nodeListStatic(target, removedNodes),
      previousSibling, nextSibling, name, namespace, mappedOldValue)

    const queue: MutationRecord[] = observer._recordQueue
    queue.push(record)
    dom.window._pendingMutationObservers.add(observer)
  }

  /**
   * 6. Queue a mutation observer microtask.
   */
  observer_queueAMutationObserverMicrotask()
}

/**
 * Queues a tree mutation record for target.
 * 
 * @param target - target node
 * @param addedNodes - a list od added nodes
 * @param removedNodes - a list of removed nodes
 * @param previousSibling - previous sibling of target before mutation
 * @param nextSibling - next sibling of target before mutation
 */
export function observer_queueTreeMutationRecord(target: Node,
  addedNodes: Node[], removedNodes: Node[],
  previousSibling: Node | null, nextSibling: Node | null): void {
  /**
   * To queue a tree mutation record for target with addedNodes, removedNodes, 
   * previousSibling, and nextSibling, queue a mutation record of "childList" 
   * for target with null, null, null, addedNodes, removedNodes, 
   * previousSibling, and nextSibling.
   */
  observer_queueMutationRecord("childList", target, null, null, null,
    addedNodes, removedNodes, previousSibling, nextSibling)
}

/**
 * Queues an attribute mutation record for target.
 * 
 * @param target - target node
 * @param name - name before mutation
 * @param namespace - namespace before mutation
 * @param oldValue - attribute value before mutation
 */
export function observer_queueAttributeMutationRecord(target: Node, name: string | null,
  namespace: string | null, oldValue: string | null): void {
  /**
   * To queue an attribute mutation record for target with name, namespace, 
   * and oldValue, queue a mutation record of "attributes" for target with 
   * name, namespace, oldValue, « », « », null, and null.
   */
  observer_queueMutationRecord("attributes", target, name, namespace,
    oldValue, [], [], null, null)
}

/**
 * Removes transient registered observers for the given observer.
 *
 * @param observer - a mutation observer
 */
export function observer_removeTransientRegisteredObservers(observer: MutationObserver): void {
  /**
   * 1. For each node of observer’s transient node set: remove all transient
   * registered observers whose observer is observer from node’s registered
   * observer list.
   * 2. Empty observer’s transient node set.
   */
  for (const node of observer._transientNodeSet) {
    infraList.remove(node._registeredObserverList, (registered) =>
      Guard.isTransientRegisteredObserver(registered) && registered.observer === observer)
  }
  observer._transientNodeSet.clear()
}

/**
 * Adds transient registered observers to a node removed or moved from parent.
 *
 * @param node - a node
 * @param parent - the node's old parent
 */
export function observer_addTransientRegisteredObservers(node: Node, parent: Node): void {
  if (!dom._hasObservers) return

  /**
   * 1. For each inclusive ancestor inclusiveAncestor of parent, and then for
   * each registered of inclusiveAncestor’s registered observer list:
   */
  let inclusiveAncestor = tree_getFirstAncestorNode(parent, true)
  while (inclusiveAncestor !== null) {
    for (const registered of inclusiveAncestor._registeredObserverList) {
      /**
       * 1.1. If registered’s options["subtree"] is false, then continue.
       * 1.2. Let observer be registered’s observer.
       * 1.3. Let source be registered’s source if registered is a transient
       * registered observer; otherwise registered.
       * 1.4. If node’s registered observer list contains a transient registered
       * observer whose source is source, then continue.
       */
      if (!registered.options.subtree) continue
      const observer = registered.observer
      const source = Guard.isTransientRegisteredObserver(registered) ?
        registered.source : registered
      if (node._registeredObserverList.some(ob =>
        Guard.isTransientRegisteredObserver(ob) && ob.source === source)) continue
      /**
       * 1.5. Append a new transient registered observer whose observer is
       * observer, options is source’s options, and source is source to node’s
       * registered observer list.
       * 1.6. Append a weak reference to node to observer’s transient node set.
       * 1.7. Append observer to the surrounding agent’s pending mutation
       * observers.
       * 1.8. Queue a mutation observer microtask.
       */
      node._registeredObserverList.push({ observer, options: source.options, source })
      observer._transientNodeSet.add(node)
      dom.window._pendingMutationObservers.add(observer)
      observer_queueAMutationObserverMicrotask()
    }
    inclusiveAncestor = tree_getNextAncestorNode(parent, inclusiveAncestor, true)
  }
}
