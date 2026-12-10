import {
  EventListenerOptions, AddEventListenerOptions, EventListenerEntry, EventTarget,
  AbortSignal
} from "../dom/interfaces"
import { namespace as infraNamespace } from "@oozcitak/infra"
import { Guard } from "../util"
import { abort_add, abort_updateDependentSignalReachability } from "./AbortAlgorithm"

/**
 * Converts an options argument to its dictionary, or `null` if it is a boolean.
 * WebIDL: `(EventListenerOptions or boolean)` converts null, undefined and
 * objects to the dictionary and anything else to boolean.
 *
 * @param options - options argument
 */
function optionsDictionary(options: any): any {
  if (options === null || options === undefined) return {}
  return (typeof options === "object" || typeof options === "function") ? options : null
}

/**
 * Flattens the given options argument.
 * 
 * @param options - options argument
 */
export function eventTarget_flatten(options?: EventListenerOptions | boolean): boolean {
  /**
   * 1. If options is a boolean, then return options.
   * 2. Return options’s capture.
   */
  const dict = optionsDictionary(options)
  return dict === null ? !!options : !!dict.capture
}

/**
 * Flattens the given options argument.
 * 
 * @param options - options argument
 */
export function eventTarget_flattenMore(options?: AddEventListenerOptions | boolean):
  [boolean, boolean | null, boolean, AbortSignal | null] {
  /**
   * 1. Let capture be the result of flattening options.
   * 2. Let once be false.
   * 3. Let passive and signal be null.
   * 4. If options is a dictionary: set once to options["once"], passive to
   * options["passive"] if it exists, and signal to options["signal"] if it
   * exists.
   * 5. Return capture, passive, once, and signal.
   */
  const capture = eventTarget_flatten(options)
  let once = false
  let passive: boolean | null = null
  let signal: AbortSignal | null = null
  const dict = optionsDictionary(options)
  if (dict !== null) {
    once = !!dict.once
    if (dict.passive !== undefined) passive = !!dict.passive
    if (dict.signal !== undefined) {
      // WebIDL: signal is a non-nullable AbortSignal
      if (!Guard.isAbortSignal(dict.signal)) throw new TypeError("signal is not an AbortSignal.")
      signal = dict.signal
    }
  }
  return [capture, passive, once, signal]
}

/**
 * Returns the default passive value of an event listener.
 * 
 * @param type - event type
 * @param eventTarget - event target
 */
export function eventTarget_defaultPassiveValue(type: string, eventTarget: EventTarget): boolean {
  /**
   * 1. If all of the following are true:
   * - type is one of "touchstart", "touchmove", "wheel", or "mousewheel"; and
   * - eventTarget is a Window object, or is a node whose node document is
   * eventTarget, or is a node whose node document’s document element is
   * eventTarget, or is a node whose node document’s body element is
   * eventTarget,
   * then return true.
   * 2. Return false.
   */
  if (type !== "touchstart" && type !== "touchmove" && type !== "wheel" && type !== "mousewheel") return false
  if (Guard.isWindow(eventTarget) || Guard.isDocumentNode(eventTarget)) return true
  if (!Guard.isElementNode(eventTarget)) return false
  const documentElement = eventTarget._nodeDocument.documentElement
  if (eventTarget === documentElement) return true
  // the body element: the first body or frameset child of the html element
  if (documentElement === null || documentElement._localName !== "html" ||
    documentElement._namespace !== infraNamespace.HTML) return false
  for (let child = documentElement._firstChild; child !== null; child = child._nextSibling) {
    if (Guard.isElementNode(child) && child._namespace === infraNamespace.HTML &&
      (child._localName === "body" || child._localName === "frameset")) return child === eventTarget
  }
  return false
}

/**
 * Adds a new event listener.
 * 
 * @param eventTarget - event target
 * @param listener - event listener
 */
export function eventTarget_addEventListener(eventTarget: EventTarget,
  listener: EventListenerEntry): void {

  /**
   * 1. If eventTarget is a ServiceWorkerGlobalScope object, its service 
   * worker’s script resource’s has ever been evaluated flag is set, and
   * listener’s type matches the type attribute value of any of the service
   * worker events, then report a warning to the console that this might not
   * give the expected results. [SERVICE-WORKERS]
   */
  // TODO: service worker

  /**
   * 2. If listener’s signal is non-null and is aborted, then return.
   * 3. If listener’s callback is null, then return.
   */
  if (listener.signal && listener.signal._abortReason !== undefined) return
  if (listener.callback === null) return

  /**
   * 3. If eventTarget’s event listener list does not contain an event listener
   * whose type is listener’s type, callback is listener’s callback, and capture
   * is listener’s capture, then append listener to eventTarget’s event listener
   * list.
   */
  for (let i = 0; i < eventTarget._eventListenerList.length; i++) {
    const entry = eventTarget._eventListenerList[i]
    if (entry.type === listener.type && entry.callback === listener.callback
      && entry.capture === listener.capture) {
      return
    }
  }

  eventTarget._eventListenerList.push(listener)
  if (listener.type === "abort" && (eventTarget as AbortSignal)._dependent) {
    abort_updateDependentSignalReachability(eventTarget as AbortSignal)
  }

  /**
   * 6. If listener’s signal is non-null, then add the following abort steps
   * to it: remove an event listener with eventTarget and listener.
   */
  if (listener.signal) {
    abort_add(() => {
      const index = eventTarget._eventListenerList.indexOf(listener)
      if (index !== -1) eventTarget_removeEventListener(eventTarget, listener, index)
    }, listener.signal)
  }
}

/**
 * Removes an event listener.
 * 
 * @param eventTarget - event target
 * @param listener - event listener
 */
export function eventTarget_removeEventListener(eventTarget: EventTarget,
  listener: EventListenerEntry, index: number): void {

  /**
   * 1. If eventTarget is a ServiceWorkerGlobalScope object and its service
   * worker’s set of event types to handle contains type, then report a
   * warning to the console that this might not give the expected results.
   * [SERVICE-WORKERS]
   */
  // TODO: service worker

  /**
   * 2. Set listener’s removed to true and remove listener from eventTarget’s
   * event listener list.
   */
  listener.removed = true

  eventTarget._eventListenerList.splice(index, 1)
  if (listener.type === "abort" && (eventTarget as AbortSignal)._dependent) {
    abort_updateDependentSignalReachability(eventTarget as AbortSignal)
  }
}

/**
 * Removes all event listeners.
 * 
 * @param eventTarget - event target
 */
export function eventTarget_removeAllEventListeners(eventTarget: EventTarget): void {
  /**
   * To remove all event listeners, given an EventTarget object eventTarget,
   * for each listener of eventTarget’s event listener list, remove an event
   * listener with eventTarget and listener.
   */

  for (const e of eventTarget._eventListenerList) {
    e.removed = true
  }

  eventTarget._eventListenerList.length = 0
  if ((eventTarget as AbortSignal)._dependent) {
    abort_updateDependentSignalReachability(eventTarget as AbortSignal)
  }
}
