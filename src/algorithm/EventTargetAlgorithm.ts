import {
  EventListenerOptions, AddEventListenerOptions, EventListenerEntry, EventTarget,
  AbortSignal
} from "../dom/interfaces"
import { isBoolean } from "@oozcitak/util"
import { abort_add, abort_updateDependentSignalReachability } from "./AbortAlgorithm"

/**
 * Flattens the given options argument.
 * 
 * @param options - options argument
 */
export function eventTarget_flatten(options: EventListenerOptions | boolean): boolean {
  /**
   * 1. If options is a boolean, then return options.
   * 2. Return options’s capture.
   */
  if (isBoolean(options)) {
    return options
  } else {
    return options.capture || false
  }
}

/**
 * Flattens the given options argument.
 * 
 * @param options - options argument
 */
export function eventTarget_flattenMore(options: AddEventListenerOptions | boolean):
  [boolean, boolean, boolean, AbortSignal | null] {
  /**
   * 1. Let capture be the result of flattening options.
   * 2. Let once be false.
   * 3. Let passive and signal be null.
   * 4. If options is a dictionary: set once to options["once"], passive to
   * options["passive"] if it exists, and signal to options["signal"] if it
   * exists.
   * 5. Return capture, passive, once, and signal.
   *
   * passive defaults to false here instead of the default passive value,
   * which only applies to touch and wheel events in browsers.
   */
  const capture = eventTarget_flatten(options)
  let once = false
  let passive = false
  let signal: AbortSignal | null = null
  if (!isBoolean(options)) {
    once = options.once || false
    passive = options.passive || false
    signal = options.signal ?? null
  }
  return [capture, passive, once, signal]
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
    if (entry.type === listener.type && entry.callback.handleEvent === listener.callback.handleEvent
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
