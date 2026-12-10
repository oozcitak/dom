import { string as infraString } from "@oozcitak/infra"
import { dom } from "../dom/DOMImpl"
import {
  EventPhase, PotentialEventTarget, EventPathItem, EventListenerEntry,
  EventHandler, Event, EventTarget
} from "../dom/interfaces"
import { Guard } from "../util"
import { CustomEventImpl } from "../dom/CustomEventImpl"
import { ErrorEventImpl } from "../dom/ErrorEventImpl"
import { EventImpl } from "../dom/EventImpl"
import { NotSupportedError } from "../dom/DOMException"
import { tree_rootNode, tree_retarget, tree_isAncestorOf } from "./TreeAlgorithm"
import { shadowTree_isAssigned } from "./ShadowTreeAlgorithm"
import { dom_runEventConstructingSteps } from "./DOMAlgorithm"
import { eventTarget_addEventListener, eventTarget_removeEventListener } from "./EventTargetAlgorithm"

/**
 * Defines a boolean out variable of a function.
 */
export type OutputFlag = {
  value: boolean
}

/**
 * Sets the canceled flag of an event.
 *
 * @param event - an event
 */
export function event_setTheCanceledFlag(event: Event): void {
  if (event._cancelable && !event._inPassiveListenerFlag) {
    event._canceledFlag = true
  }
}

/**
 * Initializes the value of an event.
 *
 * @param event - an event to initialize
 * @param type - the type of event
 * @param bubbles - whether the event propagates in reverse
 * @param cancelable - whether the event can be cancelled
 */
export function event_initialize(event: Event, type: string, bubbles: boolean, cancelable: boolean): void {
  event._initializedFlag = true
  event._stopPropagationFlag = false
  event._stopImmediatePropagationFlag = false
  event._canceledFlag = false
  event._isTrusted = false
  event._target = null

  event._type = type
  event._bubbles = bubbles
  event._cancelable = cancelable
}

/**
 * Creates a new event.
 *
 * @param eventInterface - event interface
 * @param realm - realm
 */
export function event_createAnEvent(eventInterface: typeof EventImpl, realm: any | undefined = undefined): Event {
  /**
   * 1. If realm is not given, then set it to null.
   * 2. Let dictionary be the result of converting the JavaScript value
   * undefined to the dictionary type accepted by eventInterface’s
   * constructor. (This dictionary type will either be EventInit or a
   * dictionary that inherits from it.)
   * 3. Let event be the result of running the inner event creation steps with
   * eventInterface, realm, the time of the occurrence that the event is
   * signaling, and dictionary.
   * 4. Initialize event’s isTrusted attribute to true.
   * 5. Return event.
   */
  if (realm === undefined) realm = null
  const dictionary = {}
  const event = event_innerEventCreationSteps(eventInterface, realm,
    new Date(), dictionary)
  event._isTrusted = true

  return event
}

/**
 * Performs event creation steps.
 *
 * @param eventInterface - event interface
 * @param realm - realm
 * @param time - time of occurrance
 * @param dictionary - event attributes
 *
 */
export function event_innerEventCreationSteps(eventInterface: typeof EventImpl, realm: any,
  time: Date, dictionary: { [key: string]: any }): Event {
  /**
   * 1. Let event be the result of creating a new object using eventInterface.
   * TODO: Implement realms
   * If realm is non-null, then use that Realm; otherwise, use the default
   * behavior defined in Web IDL.
   */
  const event = new eventInterface("")

  /**
   * 2. Set event’s initialized flag.
   * 3. Initialize event’s timeStamp attribute to a DOMHighResTimeStamp
   * representing the high resolution time from the time origin to time.
   * 4. For each member → value in dictionary, if event has an attribute
   * whose identifier is member, then initialize that attribute to value.
   * 5. Run the event constructing steps with event.
   * 6. Return event.
   */
  event._initializedFlag = true
  event._timeStamp = time.getTime()
  Object.assign(event, dictionary)
  if (dom.features.steps) {
    dom_runEventConstructingSteps(event)
  }

  return event
}

/**
 * Dispatches an event to an event target.
 *
 * @param event - the event to dispatch
 * @param target - event target
 * @param legacyTargetOverrideFlag - legacy target override flag
 * @param legacyOutputDidListenersThrowFlag - legacy output flag that returns
 * whether the event listener's callback threw an exception
 */
export function event_dispatch(event: Event, target: EventTarget,
  legacyTargetOverrideFlag: boolean = false,
  legacyOutputDidListenersThrowFlag: OutputFlag = { value: false }): boolean {

  let clearTargets = false

  /**
   * 1. Set event's dispatch flag.
   */
  event._dispatchFlag = true

  /**
   * 2. Let targetOverride be target, if legacy target override flag is not
   * given, and target's associated Document otherwise.
   *
   * _Note:_ legacy target override flag is only used by HTML and only when
   * target is a Window object.
   */
  let targetOverride: EventTarget = target
  if (legacyTargetOverrideFlag) {
    const doc = (target as any)._associatedDocument
    if (Guard.isDocumentNode(doc)) {
      targetOverride = doc
    }
  }

  /**
   * 3. Let activationTarget be null.
   * 4. Let relatedTarget be the result of retargeting event's relatedTarget
   * against target.
   * 5. If target is not relatedTarget or target is event's relatedTarget,
   * then:
  */
  let activationTarget: EventTarget | null = null
  let relatedTarget = tree_retarget(event._relatedTarget, target) as EventTarget

  if (target !== relatedTarget || target === event._relatedTarget) {
    /**
     * 5.1. Let touchTargets be a new list.
     * 5.2. For each touchTarget of event's touch target list, append the
     * result of retargeting touchTarget against target to touchTargets.
     * 5.3. Append to an event path with event, target, targetOverride,
     * relatedTarget, touchTargets, and false.
     * 5.4. Let isActivationEvent be true, if event is a MouseEvent object
     * and event's type attribute is "click", and false otherwise.
     * 5.5. If isActivationEvent is true and target has activation behavior,
     * then set activationTarget to target.
     * 5.6. Let slotable be target, if target is a slotable and is assigned,
     * and null otherwise.
     * 5.7. Let slot-in-closed-tree be false.
     * 5.8. Let parent be the result of invoking target's get the parent with
     * event.
     */
    let touchTargets: PotentialEventTarget[] = []
    for (const touchTarget of event._touchTargetList) {
      touchTargets.push(tree_retarget(touchTarget, target))
    }

    event_appendToAnEventPath(event, target, targetOverride, relatedTarget,
      touchTargets, false)

    const isActivationEvent = (Guard.isMouseEvent(event) && event._type === "click")
    if (isActivationEvent && target._activationBehavior !== undefined) {
      activationTarget = target
    }

    let slotable =
      (Guard.isSlotable(target) && shadowTree_isAssigned(target)) ?
        target : null

    let slotInClosedTree = false
    let parent = target._getTheParent(event)

    /**
     * 5.9. While parent is non-null:
     */
    while (parent !== null) {
      /**
       * 5.9.1 If slotable is non-null:
       * 5.9.1.1. Assert: parent is a slot.
       * 5.9.1.2. Set slotable to null.
       * 5.9.1.3. If parent's root is a shadow root whose mode is "closed",
       * then set slot-in-closed-tree to true.
       */
      if (slotable !== null) {
        if (!Guard.isSlot(parent)) {
          throw new Error("Parent node of a slotable should be a slot.")
        }
        slotable = null
        const root = tree_rootNode(parent, true)
        if (Guard.isShadowRoot(root) && root._mode === "closed") {
          slotInClosedTree = true
        }
      }

      /**
       * 5.9.2 If parent is a slotable and is assigned, then set slotable to
       * parent.
       * 5.9.3. Let relatedTarget be the result of retargeting event's
       * relatedTarget against parent.
       * 5.9.4. Let touchTargets be a new list.
       * 5.9.4. For each touchTarget of event's touch target list, append the
       * result of retargeting touchTarget against parent to touchTargets.
       */
      if (Guard.isSlotable(parent) && shadowTree_isAssigned(parent)) {
        slotable = parent
      }
      relatedTarget = tree_retarget(event._relatedTarget, parent)

      touchTargets = []
      for (const touchTarget of event._touchTargetList) {
        touchTargets.push(tree_retarget(touchTarget, parent))
      }

      /**
       * 5.9.6. If parent is a Window object, or parent is a node and target's
       * root is a shadow-including inclusive ancestor of parent, then:
       */
      if (Guard.isWindow(parent) || (Guard.isNode(parent) && Guard.isNode(target) &&
        tree_isAncestorOf(parent, tree_rootNode(target, true), true, true))) {
        /**
         * 5.9.6.1. If isActivationEvent is true, event's bubbles attribute
         * is true, activationTarget is null, and parent has activation
         * behavior, then set activationTarget to parent.
         * 5.9.6.2. Append to an event path with event, parent, null,
         * relatedTarget, touchTargets, and slot-in-closed-tree.
         */
        if (isActivationEvent && event._bubbles && activationTarget === null &&
          parent._activationBehavior) {
          activationTarget = parent
        }
        event_appendToAnEventPath(event, parent, null,
          relatedTarget, touchTargets, slotInClosedTree)
      } else if (parent === relatedTarget) {
        /**
         * 5.9.7. Otherwise, if parent is relatedTarget,
         * then set parent to null.
         */
        parent = null
      } else {
        /**
         * 5.9.8. Otherwise, set target to parent and then:
         * 5.9.8.1. If isActivationEvent is true, activationTarget is null,
         * and target has activation behavior, then set activationTarget
         * to target.
         * 5.9.8.2. Append to an event path with event, parent, target,
         * relatedTarget, touchTargets, and slot-in-closed-tree.
         */
        target = parent
        if (isActivationEvent && activationTarget === null &&
          target._activationBehavior) {
          activationTarget = target
        }
        event_appendToAnEventPath(event, parent, target,
          relatedTarget, touchTargets, slotInClosedTree)
      }

      /**
       * 5.9.9. If parent is non-null, then set parent to the result of
       * invoking parent's get the parent with event.
       * 5.9.10. Set slot-in-closed-tree to false.
       */
      if (parent !== null) {
        parent = parent._getTheParent(event)
      }
      slotInClosedTree = false
    }

    /**
     * 5.10. Let clearTargetsStruct be the last struct in event's path whose
     * shadow-adjusted target is non-null.
     */
    let clearTargetsStruct: EventPathItem | null = null
    const path: EventPathItem[] = event._path
    for (let i = path.length - 1; i >= 0; i--) {
      const struct = path[i]
      if (struct.shadowAdjustedTarget !== null) {
        clearTargetsStruct = struct
        break
      }
    }

    /**
     * 5.11. Let clearTargets be true if clearTargetsStruct's shadow-adjusted
     * target, clearTargetsStruct's relatedTarget, or an EventTarget object
     * in clearTargetsStruct's touch target list is a node and its root is
     * a shadow root, and false otherwise.
     */
    if (clearTargetsStruct !== null) {
      if (Guard.isNode(clearTargetsStruct.shadowAdjustedTarget) &&
        Guard.isShadowRoot(tree_rootNode(clearTargetsStruct.shadowAdjustedTarget, true))) {
        clearTargets = true
      } else if (Guard.isNode(clearTargetsStruct.relatedTarget) &&
        Guard.isShadowRoot(tree_rootNode(clearTargetsStruct.relatedTarget, true))) {
        clearTargets = true
      } else {
        for (let j = 0; j < clearTargetsStruct.touchTargetList.length; j++) {
          const struct = clearTargetsStruct.touchTargetList[j]
          if (Guard.isNode(struct) &&
            Guard.isShadowRoot(tree_rootNode(struct, true))) {
            clearTargets = true
            break
          }
        }
      }
    }

    /**
     * 5.12. If activationTarget is non-null and activationTarget has
     * legacy-pre-activation behavior, then run activationTarget's
     * legacy-pre-activation behavior.
     */
    if (activationTarget !== null &&
      activationTarget._legacyPreActivationBehavior !== undefined) {
      activationTarget._legacyPreActivationBehavior(event)
    }

    /**
     * 5.13. For each struct in event's path, in reverse order:
     */
    for (let i = path.length -1; i >= 0; i--) {
      const struct = path[i]
      /**
       * 5.13.1. If struct's shadow-adjusted target is non-null, then set
       * event's eventPhase attribute to AT_TARGET.
       * 5.13.2. Otherwise, set event's eventPhase attribute to
       * CAPTURING_PHASE.
       * 5.13.3. Invoke with struct, event, "capturing", and
       * legacyOutputDidListenersThrowFlag if given.
       */
      if (struct.shadowAdjustedTarget !== null) {
        event._eventPhase = EventPhase.AtTarget
      } else {
        event._eventPhase = EventPhase.Capturing
      }

      event_invoke(struct, event, "capturing",
        legacyOutputDidListenersThrowFlag)
    }

    /**
     * 5.14. For each struct in event's path
     */
    for (let i = 0; i < path.length; i++) {
      const struct = path[i]
      /**
       * 5.14.1. If struct's shadow-adjusted target is non-null, then set
       * event's eventPhase attribute to AT_TARGET.
       * 5.14.2. Otherwise:
       * 5.14.2.1. If event's bubbles attribute is false, then continue.
       * 5.14.2.2. Set event's eventPhase attribute to BUBBLING_PHASE.
       * 5.14.3. Invoke with struct, event, "bubbling", and
       * legacyOutputDidListenersThrowFlag if given.
       */
      if (struct.shadowAdjustedTarget !== null) {
        event._eventPhase = EventPhase.AtTarget
      } else {
        if (!event._bubbles) continue
        event._eventPhase = EventPhase.Bubbling
      }

      event_invoke(struct, event, "bubbling",
        legacyOutputDidListenersThrowFlag)
    }
  }

  /**
   * 6. Set event's eventPhase attribute to NONE.
   * 7. Set event's currentTarget attribute to null.
   * 8. Set event's path to the empty list.
   * 9. Unset event's dispatch flag, stop propagation flag, and stop
   * immediate propagation flag.
   */
  event._eventPhase = EventPhase.None
  event._currentTarget = null
  event._path = []
  event._dispatchFlag = false
  event._stopPropagationFlag = false
  event._stopImmediatePropagationFlag = false

  /**
   * 10. If clearTargets, then:
   * 10.1. Set event's target to null.
   * 10.2. Set event's relatedTarget to null.
   * 10.3. Set event's touch target list to the empty list.
   */
  if (clearTargets) {
    event._target = null
    event._relatedTarget = null
    event._touchTargetList = []
  }

  /**
   * 11. If activationTarget is non-null, then:
   * 11.1. If event's canceled flag is unset, then run activationTarget's
   * activation behavior with event.
   * 11.2. Otherwise, if activationTarget has legacy-canceled-activation
   * behavior, then run activationTarget's legacy-canceled-activation
   * behavior.
   */
  if (activationTarget !== null) {
    if (!event._canceledFlag && activationTarget._activationBehavior !== undefined) {
      activationTarget._activationBehavior(event)
    } else if (activationTarget._legacyCanceledActivationBehavior !== undefined) {
      activationTarget._legacyCanceledActivationBehavior(event)
    }
  }

  /**
   * 12. Return false if event's canceled flag is set, and true otherwise.
   */
  return !event._canceledFlag
}

/**
 * Appends a new struct to an event's path.
 *
 * @param event - an event
 * @param invocationTarget - the target of the invocation
 * @param shadowAdjustedTarget - shadow-root adjusted event target
 * @param relatedTarget - related event target
 * @param touchTargets - a list of touch targets
 * @param slotInClosedTree - if the target's parent is a closed shadow root
 */
export function event_appendToAnEventPath(event: Event,
  invocationTarget: EventTarget, shadowAdjustedTarget: PotentialEventTarget,
  relatedTarget: PotentialEventTarget, touchTargets: PotentialEventTarget[],
  slotInClosedTree: boolean): void {

  /**
   * 1. Let invocationTargetInShadowTree be false.
   * 2. If invocationTarget is a node and its root is a shadow root, then
   * set invocationTargetInShadowTree to true.
   */
  let invocationTargetInShadowTree = false
  if (Guard.isNode(invocationTarget) &&
    Guard.isShadowRoot(tree_rootNode(invocationTarget))) {
    invocationTargetInShadowTree = true
  }

  /**
   * 3. Let root-of-closed-tree be false.
   * 4. If invocationTarget is a shadow root whose mode is "closed", then
   * set root-of-closed-tree to true.
   */
  let rootOfClosedTree = false
  if (Guard.isShadowRoot(invocationTarget) &&
    invocationTarget._mode === "closed") {
    rootOfClosedTree = true
  }

  /**
   * 5. Append a new struct to event's path whose invocation target is
   * invocationTarget, invocation-target-in-shadow-tree is
   * invocationTargetInShadowTree, shadow-adjusted target is
   * shadowAdjustedTarget, relatedTarget is relatedTarget,
   * touch target list is touchTargets, root-of-closed-tree is
   * root-of-closed-tree, and slot-in-closed-tree is slot-in-closed-tree.
   */
  event._path.push({
    invocationTarget: invocationTarget,
    invocationTargetInShadowTree: invocationTargetInShadowTree,
    shadowAdjustedTarget: shadowAdjustedTarget,
    relatedTarget: relatedTarget,
    touchTargetList: touchTargets,
    rootOfClosedTree: rootOfClosedTree,
    slotInClosedTree: slotInClosedTree
  })
}

/**
 * Invokes an event.
 *
 * @param struct - a struct defining event's path
 * @param event - the event to invoke
 * @param phase - event phase
 * @param legacyOutputDidListenersThrowFlag - legacy output flag that returns
 * whether the event listener's callback threw an exception
 */
export function event_invoke(struct: EventPathItem, event: Event,
  phase: "capturing" | "bubbling",
  legacyOutputDidListenersThrowFlag: OutputFlag = { value: false }): void {

  /**
   * 1. Set event's target to the shadow-adjusted target of the last struct
   * in event's path, that is either struct or preceding struct, whose
   * shadow-adjusted target is non-null.
   */
  const path: EventPathItem[] = event._path
  let index = -1
  for (let i = 0; i < path.length; i++) {
    if (path[i] === struct) {
      index = i
      break
    }
  }
  if (index !== -1) {
    let item = path[index]
    if (item.shadowAdjustedTarget !== null) {
      event._target = item.shadowAdjustedTarget
    } else if (index > 0) {
      item = path[index - 1]
      if (item.shadowAdjustedTarget !== null) {
        event._target = item.shadowAdjustedTarget
      }
    }
  }

  /**
   * 2. Set event's relatedTarget to struct's relatedTarget.
   * 3. Set event's touch target list to struct's touch target list.
   * 4. If event's stop propagation flag is set, then return.
   * 5. Initialize event's currentTarget attribute to struct's invocation
   * target.
   * 6. Let listeners be a clone of event's currentTarget attribute value's
   * event listener list.
   *
   * _Note:_ This avoids event listeners added after this point from being
   * run. Note that removal still has an effect due to the removed field.
   */
  event._relatedTarget = struct.relatedTarget
  event._touchTargetList = struct.touchTargetList
  if (event._stopPropagationFlag) return
  event._currentTarget = struct.invocationTarget
  const currentTarget = event._currentTarget
  const targetListeners: EventListenerEntry[] = currentTarget._eventListenerList
  const listeners: EventListenerEntry[] = new Array(...targetListeners)

  /**
   * 7. Let found be the result of running inner invoke with event, listeners,
   * phase, and legacyOutputDidListenersThrowFlag if given.
   */
  const found = event_innerInvoke(event, listeners, phase, struct,
    legacyOutputDidListenersThrowFlag)

  /**
   * 8. If found is false and event's isTrusted attribute is true, then:
   */
  if (!found && event._isTrusted) {
    /**
     * 8.1. Let originalEventType be event's type attribute value.
     * 8.2. If event's type attribute value is a match for any of the strings
     * in the first column in the following table, set event's type attribute
     * value to the string in the second column on the same row as the matching
     * string, and return otherwise.
     *
     * Event type           | Legacy event type
     * -------------------------------------------------
     * "animationend"       | "webkitAnimationEnd"
     * "animationiteration" | "webkitAnimationIteration"
     * "animationstart"     | "webkitAnimationStart"
     * "transitionend"      | "webkitTransitionEnd"
     */
    const originalEventType: string = event._type
    if (originalEventType === "animationend") {
      event._type = "webkitAnimationEnd"
    } else if (originalEventType === "animationiteration") {
      event._type = "webkitAnimationIteration"
    } else if (originalEventType === "animationstart") {
      event._type = "webkitAnimationStart"
    } else if (originalEventType === "transitionend") {
      event._type = "webkitTransitionEnd"
    }

    /**
     * 8.3. Inner invoke with event, listeners, phase, and
     * legacyOutputDidListenersThrowFlag if given.
     * 8.4. Set event's type attribute value to originalEventType.
     */
    event_innerInvoke(event, listeners, phase, struct,
      legacyOutputDidListenersThrowFlag)
    event._type = originalEventType
  }
}

/**
 * Invokes an event.
 *
 * @param event - the event to invoke
 * @param listeners - event listeners
 * @param phase - event phase
 * @param struct - a struct defining event's path
 * @param legacyOutputDidListenersThrowFlag - legacy output flag that returns
 * whether the event listener's callback threw an exception
 */
export function event_innerInvoke(event: Event, listeners: EventListenerEntry[],
  phase: "capturing" | "bubbling", struct: EventPathItem,
  legacyOutputDidListenersThrowFlag: OutputFlag = { value: false }): boolean {

  /**
   * 1. Let found be false.
   * 2. For each listener in listeners, whose removed is false:
   */
  let found = false

  for (let i = 0; i < listeners.length; i++) {
    const listener = listeners[i]
    if (!listener.removed) {
      /**
       * 2.1. If event's type attribute value is not listener's type, then
       * continue.
       * 2.2. Set found to true.
       * 2.3. If phase is "capturing" and listener's capture is false, then
       * continue.
       * 2.4. If phase is "bubbling" and listener's capture is true, then
       * continue.
       */
      if (event._type !== listener.type) continue
      found = true
      if (phase === "capturing" && !listener.capture) continue
      if (phase === "bubbling" && listener.capture) continue

      /**
       * 2.5. If listener's once is true, then remove an event listener given
       * event's currentTarget attribute value and listener.
       */
      if (listener.once && event._currentTarget !== null) {
        const impl = event._currentTarget
        const index = impl._eventListenerList.indexOf(listener)
        if (index !== -1) {
          eventTarget_removeEventListener(impl, listener, index)
        }
      }

      /**
       * 2.6. Let global be listener callback's associated Realm's global
       * object.
       */
      // there is a single realm
      const globalObject: any = dom.window

      /**
       * 2.7. Let currentEvent be undefined.
       * 2.8. If global is a Window object, then:
       * 2.8.1. Set currentEvent to global's current event.
       * 2.8.2. If struct's invocation-target-in-shadow-tree is false, then
       * set global's current event to event.
       */
      let currentEvent: Event | undefined = undefined
      if (Guard.isWindow(globalObject)) {
        currentEvent = globalObject._currentEvent as (Event | undefined)
        if (struct.invocationTargetInShadowTree === false) {
          globalObject._currentEvent = event
        }
      }

      /**
       * 2.9. If listener's passive is true, then set event's in passive
       * listener flag.
       * 2.10. Call a user object's operation with listener's callback,
       * "handleEvent", « event », and event's currentTarget attribute value.
       */
      if (listener.passive) event._inPassiveListenerFlag = true
      try {
        /**
         * Call a user object's operation: a callable callback is called with
         * event's currentTarget as this value, otherwise its handleEvent
         * property is looked up on each call and called with the callback as
         * this value.
         */
        const callback = listener.callback
        if (typeof callback === "function") {
          callback.call(event._currentTarget, event)
        } else {
          const handleEvent = callback.handleEvent
          if (typeof handleEvent !== "function") throw new TypeError("handleEvent is not a function.")
          handleEvent.call(callback, event)
        }
      } catch (err) {
        /**
         * If this throws an exception, then:
         * 2.10.1. Report the exception.
         * 2.10.2. Set legacyOutputDidListenersThrowFlag if given.
         *
         * _Note:_ The legacyOutputDidListenersThrowFlag is only used by
         * Indexed Database API.
         */
        event_reportAnException(err)
        legacyOutputDidListenersThrowFlag.value = true
      }

      /**
       * 2.11. Unset event's in passive listener flag.
       */
      if (listener.passive) event._inPassiveListenerFlag = false
      /**
       * 2.12. If global is a Window object, then set global's current event
       * to currentEvent.
       */
      if (Guard.isWindow(globalObject)) {
        globalObject._currentEvent = currentEvent
      }

      /**
       * 2.13. If event's stop immediate propagation flag is set, then return
       * found.
       */
      if (event._stopImmediatePropagationFlag) return found
    }
  }

  /**
   * 3. Return found.
   */
  return found
}

/**
 * Reports an exception thrown by an event listener (from the HTML standard).
 * See: https://html.spec.whatwg.org/multipage/webappapis.html#report-an-exception
 *
 * @param exception - the exception
 */
export function event_reportAnException(exception: any): void {
  /**
   * 1. Let notHandled be true.
   * 2. Let errorInfo be the result of extracting error information from
   * exception.
   * 3. If global is not in error reporting mode, then:
   * 3.1. Set global's in error reporting mode to true.
   * 3.2. Set notHandled to the result of firing an event named error at
   * global, using ErrorEvent, with the cancelable attribute initialized to
   * true, and additional attributes initialized according to errorInfo.
   * 3.3. Set global's in error reporting mode to false.
   * 4. If notHandled is true, then report exception to the developer console.
   */
  // there is no developer console; an unhandled exception is not reported further
  const global = dom.window
  if (global._errorReportingMode) return
  let message: string
  try {
    message = "Uncaught " + String(exception)
  } catch {
    message = "Uncaught exception"
  }
  global._errorReportingMode = true
  try {
    event_dispatch(new ErrorEventImpl("error",
      { cancelable: true, message: message, error: exception }), global)
  } finally {
    global._errorReportingMode = false
  }
}

/**
 * Fires an event at target.
 * @param e - event name
 * @param target - event target
 * @param eventConstructor - an event constructor, with a description of how
 * IDL attributes are to be initialized
 * @param idlAttributes - a dictionary describing how IDL attributes are
 * to be initialized
 * @param legacyTargetOverrideFlag - legacy target override flag
 */
export function event_fireAnEvent(e: string, target: EventTarget,
  eventConstructor?: typeof EventImpl, idlAttributes?: { [key: string]: any },
  legacyTargetOverrideFlag?: boolean): boolean {
  /**
   * 1. If eventConstructor is not given, then let eventConstructor be Event.
   */
  if (eventConstructor === undefined) {
    eventConstructor = EventImpl
  }

  /**
   * 2. Let event be the result of creating an event given eventConstructor,
   * in the relevant Realm of target.
   */
  const event = event_createAnEvent(eventConstructor)

  /**
   * 3. Initialize event’s type attribute to e.
   */
  event._type = e

  /**
   * 4. Initialize any other IDL attributes of event as described in the
   * invocation of this algorithm.
   * _Note:_ This also allows for the isTrusted attribute to be set to false.
   */
  if (idlAttributes) {
    for (const key in idlAttributes) {
      const idlObj = event as any
      idlObj[key] = idlAttributes[key]
    }
  }

  /**
   * 5. Return the result of dispatching event at target, with legacy target
   * override flag set if set.
   */
  return event_dispatch(event, target, legacyTargetOverrideFlag)
}

/**
 * Creates an event.
 *
 * @param eventInterface - the name of the event interface
 */
export function event_createLegacyEvent(eventInterface: string): Event {
  /**
   * 1. Let constructor be null.
   */
  let constructor: typeof EventImpl | null = null

  /**
   * TODO: Implement in HTML DOM
   * 2. If interface is an ASCII case-insensitive match for any of the strings
   * in the first column in the following table, then set constructor to the
   * interface in the second column on the same row as the matching string:
   *
   * String | Interface
   * -------|----------
   * "beforeunloadevent" | BeforeUnloadEvent
   * "compositionevent" | CompositionEvent
   * "customevent" | CustomEvent
   * "devicemotionevent" | DeviceMotionEvent
   * "deviceorientationevent" | DeviceOrientationEvent
   * "dragevent" | DragEvent
   * "event" | Event
   * "events" | Event
   * "focusevent" | FocusEvent
   * "hashchangeevent" | HashChangeEvent
   * "htmlevents" | Event
   * "keyboardevent" | KeyboardEvent
   * "messageevent" | MessageEvent
   * "mouseevent" | MouseEvent
   * "mouseevents" |
   * "storageevent" | StorageEvent
   * "svgevents" | Event
   * "textevent" | CompositionEvent
   * "touchevent" | TouchEvent
   * "uievent" | UIEvent
   * "uievents" | UIEvent
   */
  switch (infraString.asciiLowercase(String(eventInterface))) {
    case "beforeunloadevent":
      break
    case "compositionevent":
      break
    case "customevent":
      constructor = CustomEventImpl
      break
    case "devicemotionevent":
      break
    case "deviceorientationevent":
      break
    case "dragevent":
      break
    case "event":
    case "events":
      constructor = EventImpl
      break
    case "focusevent":
      break
    case "hashchangeevent":
      break
    case "htmlevents":
      break
    case "keyboardevent":
      break
    case "messageevent":
      break
    case "mouseevent":
      break
    case "mouseevents":
      break
    case "storageevent":
      break
    case "svgevents":
      break
    case "textevent":
      break
    case "touchevent":
      break
    case "uievent":
      break
    case "uievents":
      break
  }

  /**
   * 3. If constructor is null, then throw a "NotSupportedError" DOMException.
   */
  if (constructor === null) {
    throw new NotSupportedError(`Event constructor not found for interface ${eventInterface}.`)
  }

  /**
   * 4. If the interface indicated by constructor is not exposed on the
   * relevant global object of the context object, then throw a
   * "NotSupportedError" DOMException.
   * _Note:_ Typically user agents disable support for touch events in some
   * configurations, in which case this clause would be triggered for the
   * interface TouchEvent.
   */
  // TODO: Implement realms

  /**
   * 5. Let event be the result of creating an event given constructor.
   * 6. Initialize event’s type attribute to the empty string.
   * 7. Initialize event’s timeStamp attribute to a DOMHighResTimeStamp
   * representing the high resolution time from the time origin to now.
   * 8. Initialize event’s isTrusted attribute to false.
   * 9. Unset event’s initialized flag.
   */
  const event = new constructor("")
  event._type = ""
  event._timeStamp = new Date().getTime()
  event._isTrusted = false
  event._initializedFlag = false

  /**
   * 10. Return event.
   */
  return event
}

/**
 * Getter of an event handler IDL attribute.
 *
 * @param eventTarget - event target
 * @param name - event name
 */
export function event_getterEventHandlerIDLAttribute(thisObj: EventTarget,
  name: string): EventHandler {
  /**
   * 1. Let eventTarget be the result of determining the target of an event
   * handler given this object and name.
   * 2. If eventTarget is null, then return null.
   * 3. Return the result of getting the current value of the event handler
   * given eventTarget and name.
   */
  const eventTarget = event_determineTheTargetOfAnEventHandler(
    thisObj, name)
  if (eventTarget === null) return null
  return event_getTheCurrentValueOfAnEventHandler(
    eventTarget, name)
}

/**
 * Setter of an event handler IDL attribute.
 *
 * @param eventTarget - event target
 * @param name - event name
 * @param value - event handler
 */
export function event_setterEventHandlerIDLAttribute(thisObj: EventTarget,
  name: string, value: EventHandler): void {
  /**
   * 1. Let eventTarget be the result of determining the target of an event
   * handler given this object and name.
   * 2. If eventTarget is null, then return.
   * 3. If the given value is null, then deactivate an event handler given
   * eventTarget and name.
   * 4. Otherwise:
   * 4.1. Let handlerMap be eventTarget's event handler map.
   * 4.2. Let eventHandler be handlerMap[name].
   * 4.3. Set eventHandler's value to the given value.
   * 4.4. Activate an event handler given eventTarget and name.
   */
  const eventTarget = event_determineTheTargetOfAnEventHandler(
    thisObj, name)
  if (eventTarget === null) return
  if (value === null) {
    event_deactivateAnEventHandler(eventTarget, name)
  } else {
    const handlerMap = eventTarget._eventHandlerMap
    const eventHandler = handlerMap[name] || (handlerMap[name] = { value: null, listener: null })
    eventHandler.value = value
    event_activateAnEventHandler(eventTarget, name)
  }
}

/**
 * Determines the target of an event handler.
 *
 * @param eventTarget - event target
 * @param name - event name
 */
export function event_determineTheTargetOfAnEventHandler(eventTarget: EventTarget,
  name: string): EventTarget | null {
  /**
   * 1. If eventTarget is not a body element or a frameset element, then return
   * eventTarget.
   */
  return eventTarget
}

/**
 * Gets the current value of an event handler.
 *
 * @param eventTarget - event target
 * @param name - event name
 */
export function event_getTheCurrentValueOfAnEventHandler(eventTarget: EventTarget,
  name: string): EventHandler {
  /**
   * 1. Let handlerMap be eventTarget's event handler map.
   * 2. Let eventHandler be handlerMap[name].
   * 3. If eventHandler's value is an internal raw uncompiled handler, then
   * ... (content attributes are HTML only)
   * 4. Return eventHandler's value.
   */
  const eventHandler = eventTarget._eventHandlerMap[name]
  return eventHandler === undefined ? null : eventHandler.value
}

/**
 * Activates an event handler.
 *
 * @param eventTarget - event target
 * @param name - event name
 */
export function event_activateAnEventHandler(eventTarget: EventTarget,
  name: string): void {
  /**
   * 1. Let handlerMap be eventTarget's event handler map.
   * 2. Let eventHandler be handlerMap[name].
   * 3. If eventHandler's listener is not null, then return.
   * 4. Let callback be the result of creating a Web IDL EventListener
   * instance representing a reference to a function of one argument that
   * executes the steps of the event handler processing algorithm, given
   * eventTarget, name, and its argument.
   * 5. Let listener be a new event listener whose type is the event handler
   * event type corresponding to eventHandler and callback is callback.
   * 6. Add an event listener with eventTarget and listener.
   * 7. Set eventHandler's listener to listener.
   */
  const eventHandler = eventTarget._eventHandlerMap[name]
  if (eventHandler === undefined || eventHandler.listener !== null) return
  const listener: EventListenerEntry = {
    type: name.substring(2),
    callback: (event: Event) => event_processEventHandler(eventTarget, name, event),
    capture: false, passive: false, once: false, removed: false
  }
  eventTarget_addEventListener(eventTarget, listener)
  eventHandler.listener = listener
}

/**
 * Runs the event handler processing algorithm.
 *
 * @param eventTarget - event target
 * @param name - event name
 * @param event - event
 */
function event_processEventHandler(eventTarget: EventTarget, name: string,
  event: Event): void {
  /**
   * 1. Let callback be the result of getting the current value of the event
   * handler given eventTarget and name.
   * 2. If callback is null, then return.
   * 3. Let special error event handling be true if event is an ErrorEvent
   * object, event's type is "error", and event's currentTarget implements the
   * WindowOrWorkerGlobalScope mixin. Otherwise, let special error event
   * handling be false.
   * 4. Process the Event object event as follows:
   * - If special error event handling is true: invoke callback with five
   * arguments, the first one having the value of event's message attribute,
   * the second having the value of event's filename attribute, the third
   * having the value of event's lineno attribute, the fourth having the value
   * of event's colno attribute, the fifth having the value of event's error
   * attribute, and with callback this value set to event's currentTarget.
   * - Otherwise: invoke callback with one argument, the value of which is the
   * Event object event, with callback this value set to event's
   * currentTarget.
   * 5. If return value is false (or true for special error event handling),
   * then set event's canceled flag.
   */
  const callback = event_getTheCurrentValueOfAnEventHandler(eventTarget, name)
  if (callback === null) return
  const specialErrorEventHandling = event instanceof ErrorEventImpl &&
    event._type === "error" && Guard.isWindow(event._currentTarget)
  if (specialErrorEventHandling) {
    const errorEvent = event as ErrorEventImpl
    const returnValue = (callback as (...args: any[]) => any).call(event._currentTarget, errorEvent._message,
      errorEvent._filename, errorEvent._lineno, errorEvent._colno, errorEvent._error)
    if (returnValue === true) event_setTheCanceledFlag(event)
  } else {
    const returnValue = callback.call(event._currentTarget, event)
    if (returnValue === false) event_setTheCanceledFlag(event)
  }
}

/**
 * Deactivates an event handler.
 *
 * @param eventTarget - event target
 * @param name - event name
 */
export function event_deactivateAnEventHandler(eventTarget: EventTarget,
  name: string): void {
  /**
   * 1. Let handlerMap be eventTarget's event handler map.
   * 2. Let eventHandler be handlerMap[name].
   * 3. Set eventHandler's value to null.
   * 4. Let listener be eventHandler's listener.
   * 5. If listener is not null, then remove an event listener with
   * eventTarget and listener.
   * 6. Set eventHandler's listener to null.
   */
  const eventHandler = eventTarget._eventHandlerMap[name]
  if (eventHandler === undefined) return
  eventHandler.value = null
  const listener = eventHandler.listener
  if (listener !== null) {
    const index = eventTarget._eventListenerList.indexOf(listener)
    if (index !== -1) eventTarget_removeEventListener(eventTarget, listener, index)
  }
  eventHandler.listener = null
}
