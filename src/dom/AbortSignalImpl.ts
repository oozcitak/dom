import { EventHandler, AbortSignal } from "./interfaces"
import { EventTargetImpl } from "./EventTargetImpl"
import {
  event_getterEventHandlerIDLAttribute, event_setterEventHandlerIDLAttribute,
  abort_signalAbort, abort_createDependentAbortSignal
} from "../algorithm"
import { AbortError, TimeoutError } from "./DOMException"

/**
 * Represents a signal object that communicates with a DOM request and abort
 * it through an AbortController.
 */
export class AbortSignalImpl extends EventTargetImpl implements AbortSignal {

  _abortReason: any = undefined
  _abortAlgorithms: Set<(...args: any[]) => any> = new Set()
  _dependent: boolean = false
  _sourceSignals: Set<AbortSignal> = new Set()
  _dependentSignals: Set<WeakRef<AbortSignal>> = new Set()
  // dependent signals kept alive by this source, see abort_updateDependentSignalReachability
  _observedDependentSignals: Set<AbortSignal> = new Set()

  /**
   * Initializes a new instance of `AbortSignal`.
   */
  private constructor() {
    super()
  }

  /**
   * Returns an `AbortSignal` that is already aborted.
   *
   * @param reason - abort reason, defaults to an "AbortError" `DOMException`
   */
  static abort(reason?: any): AbortSignal {
    /**
     * 1. Let signal be a new AbortSignal object.
     * 2. Set signal’s abort reason to reason if it is given; otherwise to a
     * new "AbortError" DOMException.
     * 3. Return signal.
     */
    const signal = AbortSignalImpl._create()
    signal._abortReason = reason !== undefined ? reason : new AbortError()
    return signal
  }

  /**
   * Returns an `AbortSignal` that will be aborted after the given time.
   *
   * @param milliseconds - timeout in milliseconds
   */
  static timeout(milliseconds: number): AbortSignal {
    /**
     * 1. Let signal be a new AbortSignal object.
     * 2. Run steps after a timeout to signal abort given signal and a new
     * "TimeoutError" DOMException.
     * 3. Return signal.
     */
    const signal = AbortSignalImpl._create()
    // unref'd so a pending timeout does not keep the process alive
    setTimeout(() => abort_signalAbort(signal, new TimeoutError()), milliseconds).unref?.()
    return signal
  }

  /**
   * Returns an `AbortSignal` that is aborted when any of the given signals
   * is aborted.
   *
   * @param signals - a list of abort signals
   */
  static any(signals: AbortSignal[]): AbortSignal {
    /**
     * Return the result of creating a dependent abort signal from signals.
     */
    return abort_createDependentAbortSignal(signals, AbortSignalImpl._create())
  }

  /** @inheritdoc */
  get aborted(): boolean { return this._abortReason !== undefined }

  /** @inheritdoc */
  get reason(): any { return this._abortReason }

  /** @inheritdoc */
  throwIfAborted(): void {
    /**
     * Throw this’s abort reason, if this is aborted.
     */
    if (this._abortReason !== undefined) throw this._abortReason
  }

  /** @inheritdoc */
  get onabort(): EventHandler {
    return event_getterEventHandlerIDLAttribute(this, "onabort")
  }
  set onabort(val: EventHandler) {
    event_setterEventHandlerIDLAttribute(this, "onabort", val)
  }

  /**
   * Creates a new `AbortSignal`.
   */
  static _create(): AbortSignalImpl {
    return new AbortSignalImpl()
  }

}
