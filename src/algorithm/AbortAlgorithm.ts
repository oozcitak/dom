import { AbortSignal } from "../dom/interfaces"
import { AbortError } from "../dom/DOMException"
import { event_fireAnEvent } from "./EventAlgorithm"

/**
 * Adds an algorithm to the given abort signal.
 * 
 * @param algorithm - an algorithm
 * @param signal - abort signal
 */
export function abort_add(algorithm: ((...args: any[]) => any), signal: AbortSignal): void {
  /**
   * 1. If signal is aborted, then return.
   * 2. Append algorithm to signal’s abort algorithms.
   */
  if (signal._abortReason !== undefined) return
  signal._abortAlgorithms.add(algorithm)
  abort_updateDependentSignalReachability(signal)
}

/**
 * Removes an algorithm from the given abort signal.
 * 
 * @param algorithm - an algorithm
 * @param signal - abort signal
 */
export function abort_remove(algorithm: ((...args: any[]) => any), signal: AbortSignal): void {
  /**
   * To remove an algorithm algorithm from an AbortSignal signal, remove 
   * algorithm from signal’s abort algorithms.
   */
  signal._abortAlgorithms.delete(algorithm)
  abort_updateDependentSignalReachability(signal)
}

/**
 * Signals abort on the given abort signal.
 *
 * @param signal - abort signal
 * @param reason - abort reason, defaults to an "AbortError" `DOMException`
 */
export function abort_signalAbort(signal: AbortSignal, reason?: any): void {
  /**
   * 1. If signal is aborted, then return.
   * 2. Set signal’s abort reason to reason if it is given; otherwise to a new
   * "AbortError" DOMException.
   * 3. Let dependentSignalsToAbort be a new list.
   * 4. For each dependentSignal of signal’s dependent signals: if
   * dependentSignal is not aborted, then set its abort reason to signal’s
   * abort reason and append it to dependentSignalsToAbort.
   * 5. Run the abort steps for signal.
   * 6. For each dependentSignal of dependentSignalsToAbort, run the abort
   * steps for dependentSignal.
   */
  if (signal._abortReason !== undefined) return
  signal._abortReason = reason !== undefined ? reason : new AbortError()
  const dependentSignalsToAbort: AbortSignal[] = []
  for (const ref of signal._dependentSignals) {
    const dependentSignal = ref.deref()
    if (dependentSignal !== undefined && dependentSignal._abortReason === undefined) {
      dependentSignal._abortReason = signal._abortReason
      dependentSignalsToAbort.push(dependentSignal)
    }
  }
  abort_runTheAbortSteps(signal)
  for (const dependentSignal of dependentSignalsToAbort) {
    abort_runTheAbortSteps(dependentSignal)
  }
}

/**
 * Runs the abort steps for the given abort signal.
 *
 * @param signal - abort signal
 */
function abort_runTheAbortSteps(signal: AbortSignal): void {
  /**
   * 1. For each algorithm of signal’s abort algorithms: run algorithm.
   * 2. Empty signal’s abort algorithms.
   * 3. Fire an event named abort at signal.
   */
  for (const algorithm of signal._abortAlgorithms) {
    algorithm.call(signal)
  }
  signal._abortAlgorithms.clear()
  event_fireAnEvent("abort", signal)
  abort_updateDependentSignalReachability(signal)
}

/**
 * Keeps a dependent abort signal alive while it can still be aborted and
 * something observes its abort:
 * A non-aborted dependent AbortSignal object must not be garbage collected
 * while its source signals is non-empty and it has registered event listeners
 * for its abort event or its abort algorithms is non-empty.
 * Sources only hold weak references to their dependent signals, so the signal
 * is held strongly by its sources while this is true.
 *
 * @param signal - abort signal
 */
export function abort_updateDependentSignalReachability(signal: AbortSignal): void {
  if (!signal._dependent) return
  const observed = signal._abortReason === undefined && (signal._abortAlgorithms.size > 0 ||
    signal._eventListenerList.some(listener => listener.type === "abort"))
  for (const source of signal._sourceSignals) {
    if (observed) {
      source._observedDependentSignals.add(signal)
    } else {
      source._observedDependentSignals.delete(signal)
    }
  }
}

/**
 * Creates a dependent abort signal that is aborted when any of the given
 * signals is aborted.
 *
 * @param signals - a list of abort signals
 * @param resultSignal - a new abort signal to make dependent
 */
export function abort_createDependentAbortSignal(signals: AbortSignal[],
  resultSignal: AbortSignal): AbortSignal {
  /**
   * 1. Let resultSignal be a new object implementing signalInterface.
   * 2. For each signal of signals: if signal is aborted, then set
   * resultSignal’s abort reason to signal’s abort reason and return
   * resultSignal.
   */
  for (const signal of signals) {
    if (signal._abortReason !== undefined) {
      resultSignal._abortReason = signal._abortReason
      return resultSignal
    }
  }

  /**
   * 3. Set resultSignal’s dependent to true.
   * 4. For each signal of signals:
   * 4.1. If signal’s dependent is false: append signal to resultSignal’s
   * source signals, and append resultSignal to signal’s dependent signals.
   * 4.2. Otherwise, for each sourceSignal of signal’s source signals: append
   * sourceSignal to resultSignal’s source signals, and append resultSignal to
   * sourceSignal’s dependent signals.
   * 5. Return resultSignal.
   */
  resultSignal._dependent = true
  const ref = new WeakRef(resultSignal)
  const link = (source: AbortSignal) => {
    if (resultSignal._sourceSignals.has(source)) return
    resultSignal._sourceSignals.add(source)
    source._dependentSignals.add(ref)
  }
  for (const signal of signals) {
    if (!signal._dependent) {
      link(signal)
    } else {
      for (const sourceSignal of signal._sourceSignals) {
        link(sourceSignal)
      }
    }
  }
  return resultSignal
}
