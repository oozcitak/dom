import $$ from "../TestHelpers"
import { AbortSignal } from "../../src/dom/interfaces"
import { AbortError } from "../../src/dom/DOMException"
import { abort_add } from "../../src/algorithm"
import v8 from "node:v8"
import vm from "node:vm"

v8.setFlagsFromString("--expose-gc")
const gc: () => void = vm.runInNewContext("gc")

// an example function using the abort API, from:
// https://dom.spec.whatwg.org/#aborting-ongoing-activities-spec-example
function doAmazingness(options: { signal: AbortSignal }) {
  function importantWork() {
    return new Promise(resolve => setTimeout(resolve, 100))
  }

  if (options.signal.aborted) {
    return Promise.reject(new AbortError())
  }

  return new Promise<boolean>(async (resolve, reject) => {
    let aborted = false

    abort_add(() => {
      aborted = true
      reject(new AbortError())
    }, options.signal)

    for (let i = 0; i < 20; i++) {
      if (aborted) break
      // do important work
      await importantWork()
    }

    const amazingResult = true
    resolve(amazingResult)
  })
}

$$.suite('AbortController', () => {

  $$.test('abort()', async () => {
    const controller = new $$.AbortController()
    const signal = controller.signal

    $$.deepEqual(signal.aborted, false)

     doAmazingness({ signal }).then(
      () => { throw new Error("Should have been aborted!") },
      () => { $$.deepEqual(signal.aborted, true) }
    )

    controller.abort()
  })

  $$.test('abort reason', () => {
    const controller = new $$.AbortController()
    controller.abort('why')
    $$.deepEqual(controller.signal.aborted, true)
    $$.deepEqual(controller.signal.reason, 'why')
    $$.throws(() => controller.signal.throwIfAborted(), (e: any) => e === 'why')

    const other = new $$.AbortController()
    $$.deepEqual(other.signal.reason, undefined)
    $$.doesNotThrow(() => other.signal.throwIfAborted())
    other.abort()
    $$.deepEqual(other.signal.reason instanceof AbortError, true)
  })

  $$.test('AbortSignal.abort()', () => {
    const signal = $$.AbortSignal.abort()
    $$.deepEqual(signal.aborted, true)
    $$.deepEqual(signal.reason instanceof AbortError, true)
    $$.deepEqual($$.AbortSignal.abort(42).reason, 42)
  })

  $$.test('AbortSignal.timeout()', async () => {
    const signal = $$.AbortSignal.timeout(1)
    $$.deepEqual(signal.aborted, false)
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve()))
    $$.deepEqual((signal.reason as any).name, 'TimeoutError')
  })

  $$.test('AbortSignal.any()', () => {
    const c1 = new $$.AbortController()
    const c2 = new $$.AbortController()
    const any = $$.AbortSignal.any([c1.signal, c2.signal])
    const nested = $$.AbortSignal.any([any])
    let events = 0
    any.addEventListener('abort', () => events++)
    nested.addEventListener('abort', () => events++)
    c2.abort('second')
    $$.deepEqual(any.reason, 'second')
    $$.deepEqual(nested.reason, 'second')
    $$.deepEqual(events, 2)
    c1.abort('first')
    $$.deepEqual(any.reason, 'second')

    const already = $$.AbortSignal.any([$$.AbortSignal.abort('x')])
    $$.deepEqual(already.reason, 'x')
  })

  $$.test('addEventListener() signal option', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const target = doc.documentElement!
    const controller = new $$.AbortController()
    let count = 0
    target.addEventListener('test', () => count++, { signal: controller.signal })
    target.dispatchEvent(new $$.Event('test'))
    controller.abort()
    target.dispatchEvent(new $$.Event('test'))
    $$.deepEqual(count, 1)
    target.addEventListener('test', () => count++, { signal: controller.signal })
    target.dispatchEvent(new $$.Event('test'))
    $$.deepEqual(count, 1)
  })

  $$.test('nested dispatch runs once listeners once', () => {
    const doc = $$.dom.createDocument(null, 'root')
    const target = doc.documentElement!
    let first = 0
    let second = 0
    target.addEventListener('test', () => {
      first++
      target.dispatchEvent(new $$.Event('test'))
    }, { once: true })
    target.addEventListener('test', () => second++, { once: true })
    target.dispatchEvent(new $$.Event('test'))
    $$.deepEqual(first, 1)
    $$.deepEqual(second, 1)
  })

  $$.test('AbortSignal.any() keeps a signal with abort listeners alive', async () => {
    const controller = new $$.AbortController()
    let fired = 0
    // the dependent signal is only reachable through its sources
    const subscribe = () => {
      $$.AbortSignal.any([controller.signal]).onabort = () => { fired++ }
      $$.AbortSignal.any([controller.signal]).addEventListener("abort", () => { fired++ })
    }
    subscribe()
    for (let i = 0; i < 3; i++) {
      await new Promise(resolve => setImmediate(resolve))
      gc()
    }
    controller.abort()
    $$.deepEqual(fired, 2)
  })

  $$.test('AbortSignal.any() releases a signal no longer observed', () => {
    const controller = new $$.AbortController()
    const source = controller.signal as any
    const listener = () => { }
    const signal = $$.AbortSignal.any([controller.signal])
    signal.addEventListener("abort", listener)
    $$.deepEqual(source._observedDependentSignals.size, 1)
    signal.removeEventListener("abort", listener)
    $$.deepEqual(source._observedDependentSignals.size, 0)
    signal.onabort = listener
    $$.deepEqual(source._observedDependentSignals.size, 1)
    controller.abort()
    $$.deepEqual(source._observedDependentSignals.size, 0)
  })

})
