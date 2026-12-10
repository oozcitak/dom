import {
  Event, Slot, MutationObserver, Document, Window, NodeIterator, EventHandler
} from "./interfaces"
import { EventTargetImpl } from "./EventTargetImpl"
import { FixedSizeSet } from "@oozcitak/util"
import {
  create_document, event_getterEventHandlerIDLAttribute,
  event_setterEventHandlerIDLAttribute
} from "../algorithm"

/**
 * Represents a window containing a DOM document.
 */
export class WindowImpl extends EventTargetImpl implements Window {

  _currentEvent?: Event
  _errorReportingMode: boolean = false
  _signalSlots = new Set<Slot>()
  _mutationObserverMicrotaskQueued: boolean = false
  _pendingMutationObservers = new Set<MutationObserver>()
  _mutationObserverCounter = 0

  _associatedDocument: Document

  _iteratorList = new FixedSizeSet<NodeIterator>()

  /**
   * Initializes a new instance of `Window`.
   */
  protected constructor() {
    super()

    this._associatedDocument = create_document()

    // attributes of a [Global] interface are own properties; event is [Replaceable]
    Object.defineProperty(this, "event", {
      get: () => this._currentEvent,
      set: (value: any) => Object.defineProperty(this, "event",
        { value, writable: true, enumerable: true, configurable: true }),
      enumerable: true, configurable: true
    })
  }

  /** @inheritdoc */
  get document(): Document { return this._associatedDocument }

  /** @inheritdoc */
  declare readonly event: Event | undefined

  /** @inheritdoc */
  get onerror(): EventHandler {
    return event_getterEventHandlerIDLAttribute(this, "onerror")
  }
  set onerror(val: EventHandler) {
    event_setterEventHandlerIDLAttribute(this, "onerror", val)
  }

  /**
   * Creates a new window with a blank document.
   */
  static _create(): WindowImpl {
    return new WindowImpl()
  }
}
