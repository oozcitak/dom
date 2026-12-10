import { dom } from "./DOMImpl"
import {
  Node, MutationObserverInit, MutationRecord, MutationCallback, MutationObserver
} from "./interfaces"
import { Guard } from "../util"
import { list as infraList } from "@oozcitak/infra"
import { observer_removeTransientRegisteredObservers } from "../algorithm/MutationObserverAlgorithm"

/**
 * Represents an object that can be used to observe mutations to the tree of
 * nodes.
 */
export class MutationObserverImpl implements MutationObserver {

  _callback: MutationCallback
  _creationIndex: number
  _nodeList: Node[] = []
  _transientNodeSet = new Set<Node>()
  _recordQueue: MutationRecord[] = []

  /**
   * Initializes a new instance of `MutationObserver`.
   *
   * @param callback - the callback function
   */
  public constructor(callback: MutationCallback) {
    /**
     * 1. Set this's callback to callback.
     * 2. Set this's creation index to this's relevant agent's mutation
     * observer counter.
     * 3. Increase this's relevant agent's mutation observer counter by 1.
     */
    this._callback = callback
    const window = dom.window
    this._creationIndex = window._mutationObserverCounter++
  }

  /** @inheritdoc */
  observe(target: Node, options?: MutationObserverInit): void {
    options = options || {
      childList: false,
      subtree: false
    }

    /**
     * 1. If either options’s attributeOldValue or attributeFilter is present 
     * and options’s attributes is omitted, then set options’s attributes 
     * to true.
     * 2. If options’s characterDataOldValue is present and options’s 
     * characterData is omitted, then set options’s characterData to true.
     * 3. If none of options’s childList, attributes, and characterData is 
     * true, then throw a TypeError.
     * 4. If options’s attributeOldValue is true and options’s attributes is 
     * false, then throw a TypeError.
     * 5. If options’s attributeFilter is present and options’s attributes is
     *  false, then throw a TypeError.
     * 6. If options’s characterDataOldValue is true and options’s characterData 
     * is false, then throw a TypeError.
     */
    if ((options.attributeOldValue !== undefined || options.attributeFilter !== undefined) &&
      options.attributes === undefined) {
      options.attributes = true
    }
    if (options.characterDataOldValue !== undefined && options.characterData === undefined) {
      options.characterData = true
    }
    if (!options.childList && !options.attributes && !options.characterData) {
      throw new TypeError()
    }
    if (options.attributeOldValue && !options.attributes) {
      throw new TypeError()
    }
    if (options.attributeFilter !== undefined && !options.attributes) {
      throw new TypeError()
    }
    if (options.characterDataOldValue && !options.characterData) {
      throw new TypeError()
    }

    /**
     * 7. Let registered be the registered observer in target's registered
     * observer list that is not a transient registered observer and whose
     * observer is this, if any; otherwise null.
     */
    const registered = target._registeredObserverList.find(ob =>
      ob.observer === this && !Guard.isTransientRegisteredObserver(ob))

    if (registered !== undefined) {
      /**
       * 8. If registered is non-null:
       * 8.1. For each node of this's transient node set: remove all transient
       * registered observers whose source is registered from node's
       * registered observer list.
       * 8.2. Set registered's options to options.
       */
      for (const node of this._transientNodeSet) {
        infraList.remove(node._registeredObserverList, (ob) =>
          Guard.isTransientRegisteredObserver(ob) && ob.source === registered
        )
      }
      registered.options = options
    } else {
      /**
       * 9. Otherwise:
       * 9.1. Append a new registered observer whose observer is this and
       * options is options to target's registered observer list.
       * 9.2. Append target to this's node list.
       */
      target._registeredObserverList.push({ observer: this, options: options })
      dom._hasObservers = true
      this._nodeList.push(target)
    }
  }

  /** @inheritdoc */
  disconnect(): void {
    /**
     * 1. For each node of the context object’s node list, remove any 
     * registered observer from node’s registered observer list for which the 
     * context object is the observer.
     */
    for (const node of this._nodeList) {
      infraList.remove((node)._registeredObserverList, (ob) =>
        ob.observer === this
      )
    }

    /**
     * 2. Remove transient registered observers for this.
     * 3. Empty this's node list.
     * 4. Empty this's record queue.
     */
    observer_removeTransientRegisteredObservers(this)
    this._nodeList = []
    this._recordQueue = []
  }

  /** @inheritdoc */
  takeRecords(): MutationRecord[] {
    /**
     * 1. Let records be a clone of the context object’s record queue.
     * 2. Empty the context object’s record queue.
     * 3. Return records.
     */
    const records = this._recordQueue
    this._recordQueue = []
    return records
  }

}