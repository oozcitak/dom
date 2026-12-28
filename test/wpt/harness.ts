/**
 * Minimal testharness.js shim so tests ported from web-platform-tests keep their original shape.
 * Ported from https://github.com/web-platform-tests/wpt/tree/23075b0cdb0eddac0af9e66eea004877ddc7d614
 * (domparsing/ and dom/).
 */
import { test as nodeTest } from 'node:test'
import assert from 'node:assert'
import path from 'node:path'
import { inspect } from 'node:util'
import $$ from '../TestHelpers'
import * as D from '../../src/dom'
import { DOMException as DOMExceptionImpl } from '../../src/dom/DOMException'

export const allowedTypes = ["text/xml", "application/xml", "application/xhtml+xml", "image/svg+xml"]

/**
 * Known failures, keyed by test file (relative to this folder) and WPT test name. They still
 * run but do not fail the suite; remove an entry once the test passes.
 */
const expectations: Record<string, Record<string, string>> = require("./expectations.json")
const todos = expectations[path.relative(__dirname, process.argv[1] ?? "").split(path.sep).join("/")] ?? {}
const todoFor = (name: string): string | undefined => todos[name]

/**
 * Runs a WPT test. Like testharness.js, the body runs right away (tests often close over loop
 * variables); node:test then reports the result.
 */
export function test(fn: (t: TestContext) => void, name?: string): void {
  name ??= defaultName()
  const t = new TestContext(name)
  let error: unknown, failed = false
  try {
    fn.call(t, t)
  } catch (err) {
    error = err; failed = true
  } finally {
    t.cleanup()
  }
  if (!failed && t.failedStep) { error = t.error; failed = true }
  nodeTest(name, { todo: todoFor(name) }, () => { if (failed) throw error })
}

/** Runs a WPT async test, starting it right away; it passes when `t.done()` is called. */
export function async_test(fn: ((t: TestContext) => void) | string, name?: string): TestContext {
  if (typeof fn === "string") { name = fn; fn = () => { } }
  name ??= defaultName()
  const t = new TestContext(name)
  t.step(fn, t, t)
  nodeTest(name!, { todo: todoFor(name!), timeout: 5000 }, () => t.finished.finally(() => t.cleanup()))
  return t
}

/** Runs a WPT promise test with node:test. */
export function promise_test(fn: (t: TestContext) => Promise<any>, name?: string): void {
  name ??= defaultName()
  nodeTest(name, { todo: todoFor(name), timeout: 5000 }, async () => {
    const t = new TestContext(name)
    try {
      await Promise.race([fn.call(t, t), t.failed])
    } finally {
      t.cleanup()
    }
  })
}

/** testharness.js names unnamed tests after the page title: "title", "title 1", "title 2", ... */
let unnamed = 0
function defaultName(): string {
  const title = page.getElementsByTagName("title")[0]?.textContent.trim() || "Untitled"
  return unnamed++ ? `${title} ${unnamed - 1}` : title
}

/** Runs one test per `[name, ...args]` entry. */
export function generate_tests(fn: (...args: any[]) => void, tests: any[][]): void {
  for (const [name, ...args] of tests) test(() => fn(...args), name)
}

/** Setup runs before the tests that follow it, as module code. */
export function setup(fn?: any, options?: any): void {
  if (typeof fn === "function") fn()
  else options = fn
  // single_test: the page's own code is the test; it passes if it reaches done() without throwing
  if (options?.single_test) singleTest = defaultName()
}

let singleTest: string | null = null
export function done(): void {
  if (singleTest) nodeTest(singleTest, { todo: todoFor(singleTest) }, () => { })
  singleTest = null
}

/**
 * An error thrown by the page's own code while it loads (outside a test) fails the single test, or
 * else is reported as the harness status, as in testharness.js. Captured before node:test sees it,
 * since node:test would fail the whole file.
 */
process.setUncaughtExceptionCaptureCallback(error => {
  const name = singleTest ?? "Harness status"
  singleTest = null
  nodeTest(name, { todo: todoFor(name) }, () => { throw error })
})

/** A subset of testharness.js's Test object. */
export class TestContext {
  constructor(readonly name: string = "") {
    // failures are reported through node:test; unhandled, these would set the exit code to 1
    this.finished.catch(() => { })
    this.failed.catch(() => { })
  }
  private cleanups: (() => void)[] = []
  private resolve!: () => void
  private reject!: (err: any) => void
  readonly finished = new Promise<void>((res, rej) => { this.resolve = res; this.reject = rej })
  /** Rejects when a step fails, so a promise_test stops waiting. */
  readonly failed = this.finished.then(() => new Promise<never>(() => { }))

  /** The first failure of a step; like testharness.js, a failing step does not throw to its caller. */
  error: unknown = undefined
  failedStep = false
  step(fn: Function, thisObj?: any, ...args: any[]): any {
    try {
      return fn.apply(thisObj ?? this, args)
    } catch (err) {
      if (!this.failedStep) { this.failedStep = true; this.error = err }
      this.reject(err)
    }
  }
  // like testharness.js, `this` in a step function is the test unless thisObj is given
  step_func(fn: Function, thisObj?: any): (...args: any[]) => any {
    return (...args: any[]) => this.step(fn, thisObj ?? this, ...args)
  }
  step_func_done(fn?: Function, thisObj?: any): (...args: any[]) => any {
    return (...args: any[]) => {
      if (fn) this.step(fn, thisObj ?? this, ...args)
      this.done()
    }
  }
  unreached_func(msg?: string): () => void {
    return this.step_func(() => assert_unreached(msg))
  }
  step_timeout(fn: Function, ms: number, ...args: any[]): any {
    return setTimeout(() => this.step(fn, this, ...args), ms)
  }
  add_cleanup(fn: () => void): void { this.cleanups.push(fn) }
  cleanup(): void { for (const fn of this.cleanups.splice(0)) fn() }
  done(): void { this.resolve() }
}

export const step_timeout = (fn: Function, ms: number, ...args: any[]) => setTimeout(() => fn(...args), ms)

/** Describes a value for a failure message; never dumps a whole node tree. */
export function format_value(val: any): string {
  if (typeof val === "string") return JSON.stringify(val)
  if (Array.isArray(val)) return `[${val.map(format_value).join(", ")}]`
  if (val && typeof val === "object" && typeof val.nodeType === "number") {
    const id = val.id ? `#${val.id}` : ""
    return val.nodeType === 1 ? `Element <${val.localName}${id}>` : `${val.constructor?.name ?? "Node"} ${JSON.stringify(val.nodeName)}`
  }
  if (val && typeof val === "object" && typeof val.constructor === "function" && val.constructor !== Object && !Array.isArray(val)) {
    // a platform object (Window, Event, ...): its interface name, not its internal slots
    const name = String(val.constructor.name).replace(/Impl$/, "")
    return typeof val.type === "string" ? `${name} ${JSON.stringify(val.type)}` : `object "[object ${name}]"`
  }
  if (val && typeof val === "object") return inspect(val, { depth: 0, breakLength: Infinity }).slice(0, 100)
  return String(val)
}

/**
 * Fails with a plain message. node:assert's own errors keep `actual` and `expected`, and the
 * test runner then diffs whole circular node trees, which can take minutes.
 */
function check(ok: boolean, msg: string | undefined, detail: () => string): void {
  if (!ok) throw new assert.AssertionError({ message: msg ? `${msg}: ${detail()}` : detail() })
}
const same = (a: any, b: any) => Object.is(a, b) || a === b

export const assert_true = (actual: any, msg?: string) =>
  check(actual === true, msg, () => `expected true got ${format_value(actual)}`)
export const assert_false = (actual: any, msg?: string) =>
  check(actual === false, msg, () => `expected false got ${format_value(actual)}`)
export const assert_equals = (actual: any, expected: any, msg?: string) =>
  check(same(actual, expected), msg, () => `expected ${format_value(expected)} but got ${format_value(actual)}`)
export const assert_not_equals = (actual: any, expected: any, msg?: string) =>
  check(!same(actual, expected), msg, () => `got disallowed value ${format_value(actual)}`)
export const assert_in_array = (actual: any, expected: any[], msg?: string) =>
  check(expected.includes(actual), msg, () => `value ${format_value(actual)} not in array ${format_value(expected)}`)
export const assert_unreached = (msg?: string): never => assert.fail(msg ?? "Reached unreachable code")
export const assert_array_equals = (actual: any, expected: any, msg?: string) => {
  check(actual && typeof actual.length === "number", msg, () => `value is not array-like: ${format_value(actual)}`)
  check(actual.length === expected.length, msg, () => `lengths differ, expected ${format_value(Array.from(expected))} got ${format_value(Array.from(actual))}`)
  for (let i = 0; i < expected.length; i++) {
    check(same(actual[i], expected[i]), msg, () => `expected ${format_value(expected[i])} but got ${format_value(actual[i])} at index ${i}`)
  }
}
export const assert_object_equals = (actual: any, expected: any, msg?: string) => {
  let ok = true
  try { assert.deepStrictEqual(actual, expected) } catch { ok = false }
  check(ok, msg, () => `expected ${format_value(expected)} but got ${format_value(actual)}`)
}
export const assert_class_string = (obj: any, cls: string, msg?: string) =>
  assert_equals(Object.prototype.toString.call(obj), `[object ${cls}]`, msg)
export const assert_own_property = (obj: any, prop: PropertyKey, msg?: string) =>
  check(Object.prototype.hasOwnProperty.call(obj, prop), msg, () => `expected own property ${String(prop)}`)
export const assert_not_own_property = (obj: any, prop: PropertyKey, msg?: string) =>
  check(!Object.prototype.hasOwnProperty.call(obj, prop), msg, () => `unexpected own property ${String(prop)}`)
export const assert_inherits = (obj: any, prop: PropertyKey, msg?: string) =>
  check(!Object.prototype.hasOwnProperty.call(obj, prop) && prop in obj, msg, () => `expected inherited property ${String(prop)}`)
export const assert_idl_attribute = assert_inherits
export const assert_readonly = (obj: any, prop: PropertyKey, msg?: string) => {
  const initial = obj[prop]
  try { obj[prop] = initial + "a" } catch { /* strict mode setter-less assignment */ }
  check(same(obj[prop], initial), msg, () => `${String(prop)} should be readonly`)
}
export const assert_regexp_match = (actual: any, re: RegExp, msg?: string) =>
  check(re.test(actual), msg, () => `expected ${format_value(actual)} to match ${re}`)
export const assert_less_than = (actual: number, expected: number, msg?: string) =>
  check(actual < expected, msg, () => `expected a number less than ${expected} but got ${actual}`)
export const assert_greater_than = (actual: number, expected: number, msg?: string) =>
  check(actual > expected, msg, () => `expected a number greater than ${expected} but got ${actual}`)
export const assert_less_than_equal = (actual: number, expected: number, msg?: string) =>
  check(actual <= expected, msg, () => `expected a number less than or equal to ${expected} but got ${actual}`)
export const assert_greater_than_equal = (actual: number, expected: number, msg?: string) =>
  check(actual >= expected, msg, () => `expected a number greater than or equal to ${expected} but got ${actual}`)
export const assert_approx_equals = (actual: number, expected: number, epsilon: number, msg?: string) =>
  check(Math.abs(actual - expected) <= epsilon, msg, () => `expected ${expected} +/- ${epsilon} but got ${actual}`)

export const assert_implements = (condition: any, msg?: string) =>
  check(!!condition, msg, () => "feature not implemented")
export const assert_implements_optional = assert_implements

/** testharness.js's EventWatcher: waits for events in order and fails the test on unexpected ones. */
export class EventWatcher {
  private waiting: { types: string[], events: Event[], record: boolean, resolve: (v: any) => void, reject: (e: any) => void } | null = null
  private listener = (event: any) => {
    const w = this.waiting
    this.test.step(() => {
      if (!w) assert_unreached(`Not expecting event, but got ${event.type} event`)
      assert_equals(event.type, w!.types[0], `Expected ${w!.types[0]} event, but got ${event.type} event instead`)
    })
    if (!w || event.type !== w.types[0]) return
    w.types.shift(); w.events.push(event)
    if (w.types.length === 0) { this.waiting = null; w.resolve(w.record ? w.events : event) }
  }

  constructor(private test: TestContext, private target: any, private eventTypes: string | string[],
    private timeoutPromise?: () => Promise<any>) {
    for (const type of ([] as string[]).concat(eventTypes)) target.addEventListener(type, this.listener)
  }

  wait_for(types: string | string[], options?: { record?: "all" }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.waiting = { types: ([] as string[]).concat(types), events: [], record: options?.record === "all", resolve, reject }
      this.timeoutPromise?.().then(() => {
        if (this.waiting) this.test.step(() => assert_unreached(`Timed out waiting for ${this.waiting!.types.join(", ")}`))
      })
    })
  }

  stop_watching(): void {
    for (const type of ([] as string[]).concat(this.eventTypes)) this.target.removeEventListener(type, this.listener)
  }
}

/** Legacy DOMException codes and their names, as testharness.js accepts either. */
const codeNames: Record<string, string> = {
  INDEX_SIZE_ERR: "IndexSizeError", HIERARCHY_REQUEST_ERR: "HierarchyRequestError",
  WRONG_DOCUMENT_ERR: "WrongDocumentError", INVALID_CHARACTER_ERR: "InvalidCharacterError",
  NO_MODIFICATION_ALLOWED_ERR: "NoModificationAllowedError", NOT_FOUND_ERR: "NotFoundError",
  NOT_SUPPORTED_ERR: "NotSupportedError", INUSE_ATTRIBUTE_ERR: "InUseAttributeError",
  INVALID_STATE_ERR: "InvalidStateError", SYNTAX_ERR: "SyntaxError",
  INVALID_MODIFICATION_ERR: "InvalidModificationError", NAMESPACE_ERR: "NamespaceError",
  INVALID_ACCESS_ERR: "InvalidAccessError", TYPE_MISMATCH_ERR: "TypeMismatchError",
  SECURITY_ERR: "SecurityError", NETWORK_ERR: "NetworkError", ABORT_ERR: "AbortError",
  URL_MISMATCH_ERR: "URLMismatchError", QUOTA_EXCEEDED_ERR: "QuotaExceededError",
  TIMEOUT_ERR: "TimeoutError", INVALID_NODE_TYPE_ERR: "InvalidNodeTypeError",
  DATA_CLONE_ERR: "DataCloneError",
}
const codeNumbers = Object.values(codeNames)

function domExceptionName(type: string | number): string {
  return typeof type === "number" ? codeNumbers[type - 1] : (codeNames[type] ?? type)
}

function thrown(fn: () => any, msg: string | undefined): any {
  try { fn() } catch (err) { return err }
  return check(false, msg, () => "function did not throw")
}
async function rejected(promise: Promise<any>, msg: string | undefined): Promise<any> {
  try { await promise } catch (err) { return err }
  return check(false, msg, () => "promise did not reject")
}
const describe = (err: any) => err instanceof Error ? `${err.name}: ${err.message}` : format_value(err)
const isDOMException = (err: any, name: string) => err instanceof Error && err.name === name
const isJSError = (err: any, ctor: any) => err instanceof ctor || (err instanceof Error && err.name === ctor.name)

export function assert_throws_dom(type: string | number, fnOrCtor: any, fnOrMsg?: any, msg?: string): void {
  // the optional constructor argument names the realm's DOMException; there is only one realm here
  const [fn, message] = typeof fnOrMsg === "function" ? [fnOrMsg, msg] : [fnOrCtor, fnOrMsg]
  const name = domExceptionName(type)
  const err = thrown(fn, message)
  check(isDOMException(err, name), message, () => `expected DOMException ${name} but got ${describe(err)}`)
}
export function assert_throws_js(ctor: any, fn: () => any, msg?: string): void {
  const err = thrown(fn, msg)
  check(isJSError(err, ctor), msg, () => `expected ${ctor.name} but got ${describe(err)}`)
}
export function assert_throws_exactly(value: any, fn: () => any, msg?: string): void {
  const err = thrown(fn, msg)
  check(same(err, value), msg, () => `expected ${format_value(value)} but got ${describe(err)}`)
}
export async function promise_rejects_dom(t: any, type: string | number, promiseOrCtor: any, promiseOrMsg?: any, msg?: string): Promise<void> {
  const [promise, message] = promiseOrMsg instanceof Promise ? [promiseOrMsg, msg] : [promiseOrCtor, promiseOrMsg]
  const name = domExceptionName(type)
  const err = await rejected(promise, message)
  check(isDOMException(err, name), message, () => `expected DOMException ${name} but got ${describe(err)}`)
}
export async function promise_rejects_js(t: any, ctor: any, promise: Promise<any>, msg?: string): Promise<void> {
  const err = await rejected(promise, msg)
  check(isJSError(err, ctor), msg, () => `expected ${ctor.name} but got ${describe(err)}`)
}
export async function promise_rejects_exactly(t: any, value: any, promise: Promise<any>, msg?: string): Promise<void> {
  const err = await rejected(promise, msg)
  check(same(err, value), msg, () => `expected ${format_value(value)} but got ${describe(err)}`)
}

// browser globals the tests use; `document` is an HTML document like the page hosting a WPT test
export const document: any = $$.dom.createHTMLDocument()
// the window's associated document, used by constructors such as new Range() and new Text()
D.dom.window._associatedDocument = document
export const DOMParser: any = $$.DOMParser
export const XMLSerializer: any = $$.XMLSerializer
export const Document: any = D.Document
export const XMLDocument: any = D.XMLDocument
export const DocumentFragment: any = D.DocumentFragment
export const DocumentType: any = D.DocumentType
export const DOMImplementation: any = D.DOMImplementation
export const Node: any = D.Node
export const Element: any = D.Element
export const Attr: any = D.Attr
export const CharacterData: any = D.CharacterData
export const Text: any = D.Text
export const CDATASection: any = D.CDATASection
export const Comment: any = D.Comment
export const ProcessingInstruction: any = D.ProcessingInstruction
export const NodeList: any = D.NodeList
export const HTMLCollection: any = D.HTMLCollection
export const NamedNodeMap: any = D.NamedNodeMap
export const DOMTokenList: any = D.DOMTokenList
export const NodeFilter: any = D.NodeFilter
export const NodeIterator: any = D.NodeIterator
export const TreeWalker: any = D.TreeWalker
export const Range: any = D.Range
export const StaticRange: any = D.StaticRange
export const AbstractRange: any = D.AbstractRange
export const Event: any = D.Event
export const CustomEvent: any = D.CustomEvent
export const ErrorEvent: any = D.ErrorEvent
export const EventTarget: any = D.EventTarget
export const AbortController: any = D.AbortController
export const AbortSignal: any = D.AbortSignal
export const MutationObserver: any = D.MutationObserver
export const MutationRecord: any = D.MutationRecord
export const ShadowRoot: any = D.ShadowRoot
export const DOMException: any = DOMExceptionImpl

// HTML's document.head and document.body, which many DOM tests use; the library implements only DOM
const htmlNS = "http://www.w3.org/1999/xhtml"
function htmlChild(doc: any, ...names: string[]): any {
  const html = doc.documentElement
  if (!html || html.localName !== "html" || html.namespaceURI !== htmlNS) return null
  for (let c = html.firstElementChild; c; c = c.nextElementSibling) {
    if (names.includes(c.localName) && c.namespaceURI === htmlNS) return c
  }
  return null
}
Object.defineProperty(Document.prototype, "head", { configurable: true, get() { return htmlChild(this, "head") } })
Object.defineProperty(Document.prototype, "body", { configurable: true, get() { return htmlChild(this, "body", "frameset") } })

/** The page's window: the library's Window, the parent of `document` in event paths. */
export const window: any = D.dom.window
export const self: any = window
/** The page's location; there is no URL, so no query string or fragment either. */
export const location: any = { href: "about:blank", search: "", hash: "", toString() { return this.href } }
export const addEventListener = window.addEventListener.bind(window)
export const removeEventListener = window.removeEventListener.bind(window)
export const dispatchEvent = window.dispatchEvent.bind(window)
/** There is no rendering: the next "frame" is the next task. */
export const requestAnimationFrame = (callback: (time: number) => void): any => setTimeout(() => callback(performance.now()))

// WPT tests eval() strings that name page globals; Node.js's own Event, AbortSignal etc. stay as they are
Object.assign(globalThis, { document, location, addEventListener, removeEventListener, dispatchEvent, requestAnimationFrame })
for (const [name, value] of Object.entries({ ...D, DOMParser, XMLSerializer })) {
  if (typeof value !== "function" || name === "dom") continue
  if (!(name in globalThis)) Object.assign(globalThis, { [name]: value })
  // interface objects are non-enumerable properties of the window, as in a browser
  if (!(name in window)) Object.defineProperty(window, name, { value, writable: true, configurable: true })
}

/**
 * Stand in for iframes: an iframe gets a document of its own, chosen by its `src` (see
 * frameSource), once it is in a document, and a `load` event after it is inserted. The frame's
 * window shares this window's interface objects; there is only one realm.
 */
const frameSources: Record<string, [string, string]> = {
  "about:blank": ["<html xmlns='http://www.w3.org/1999/xhtml'><head></head><body></body></html>", "text/html"],
  "/common/dummy.xml": ["<foo>Dummy XML document</foo>", "application/xml"],
  "/common/dummy.xhtml": ['<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Dummy XHTML document</title></head><body /></html>', "application/xhtml+xml"],
}
/** Registers the content of a page the test loads in an iframe; "text/html" content must be XHTML. */
export function frameSource(url: string, source: string, type = "text/html"): void { frameSources[url] = [source, type] }

const frameWindows = new WeakMap<object, any>()
const documentWindows = new WeakMap<object, any>()
Object.defineProperty(Document.prototype, "defaultView", { configurable: true, get() { return this === page ? window : documentWindows.get(this) ?? null } })
function frameWindow(iframe: any): any {
  if (!iframe.isConnected) return null
  let w = frameWindows.get(iframe)
  if (!w) {
    // `src` is an HTML-only attribute: a test's iframe.src = ... sets a plain property
    const url = (Object.hasOwn(iframe, "src") ? iframe.src : iframe.getAttribute("src") || "about:blank").replace(/#.*/, "")
    const [source, type] = frameSources[url] ?? frameSources[url.replace(/^.*\//, "")] ?? frameSources["about:blank"]
    let doc: any
    if (type === "text/html") {  // XHTML markup, re-created as an HTML document
      doc = document.implementation.createHTMLDocument()
      if (source) doc.replaceChild(doc.importNode(new DOMParser().parseFromString(source, "application/xhtml+xml").documentElement, true), doc.documentElement)
    } else {
      doc = new DOMParser().parseFromString(source, type)
    }
    w = Object.create(window, { _associatedDocument: { value: doc }, frameElement: { value: iframe }, parent: { value: window } })
    frameWindows.set(iframe, w)
    documentWindows.set(doc, w)
  }
  return w
}
const isFrame = (el: any) => el.localName === "iframe" && el.namespaceURI === htmlNS
Object.defineProperty(Element.prototype, "contentWindow", { configurable: true, get() { return isFrame(this) ? frameWindow(this) : undefined } })
Object.defineProperty(Element.prototype, "contentDocument", { configurable: true, get() { return isFrame(this) ? frameWindow(this)?.document ?? null : undefined } })
const frames = () => Array.from(page.getElementsByTagName("iframe")).filter(isFrame).map(frameWindow)
Object.defineProperty(window, "frames", { configurable: true, get: frames })
Object.defineProperty(globalThis, "frames", { configurable: true, get: frames })
// the window is the page's global object, which also holds the JavaScript built-ins
for (const name of ["DOMException", "Object", "Function", "Array", "Symbol", "Promise", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError"]) {
  if (!Object.hasOwn(window, name)) Object.defineProperty(window, name, { configurable: true, writable: true, value: name === "DOMException" ? DOMException : (globalThis as any)[name] })
}

// fire `load` at inserted iframes
const loaded = new WeakSet<object>()
function watchFrames(doc: any): void {
  const scan = () => {
    for (const iframe of Array.from(doc.getElementsByTagName("iframe")) as any[]) {
      if (!isFrame(iframe) || loaded.has(iframe)) continue
      loaded.add(iframe)
      setTimeout(() => {
        frameWindow(iframe)
        const event = new D.Event("load")
        iframe.dispatchEvent(event)
        if (typeof iframe.onload === "function") iframe.onload.call(iframe, event)  // an HTML-only event handler
      })
    }
  }
  scan()
  new MutationObserver(scan).observe(doc, { childList: true, subtree: true })
}
watchFrames(document)

// the page finishes loading after the test file's own code has run
setTimeout(() => {
  page.dispatchEvent(new D.Event("DOMContentLoaded", { bubbles: true }))
  window.dispatchEvent(new D.Event("load"))
  process.setUncaughtExceptionCaptureCallback(null)
})

let page: any = document

/**
 * Stand in for an XML test page (.xhtml, .svg, .xml): parses the page's whole source and makes it
 * the page document. Scripts are kept as empty elements; the test's code runs after the page is parsed.
 */
export function xmlPage(source: string, type = "application/xhtml+xml"): any {
  page = new DOMParser().parseFromString(source, type)
  watchFrames(page)
  D.dom.window._associatedDocument = page
  ;(globalThis as any).document = page
  return page
}

/**
 * Stand in for the markup of a WPT test page: parse `markup` as XHTML and append it to the
 * head or body of `document`. HTML-only syntax (unclosed tags, unquoted attributes) must be
 * made well-formed by the port.
 */
export function head(markup: string): void { load(document.head, markup) }
export function body(markup: string): void { load(document.body, markup) }

function load(parent: any, markup: string): void {
  const parsed = new DOMParser().parseFromString(
    `<root xmlns="http://www.w3.org/1999/xhtml">${markup}</root>`, "application/xml")
  for (const child of Array.from(parsed.documentElement.childNodes)) {
    parent.appendChild(document.importNode(child, true))
  }
}
/** WPT's checkMetadata, without the URL checks (they depend on the hosting page) and `location` (an HTML-only attribute). */
export function checkMetadata(doc: any, contentType: string): void {
  assert_true(doc instanceof Document, "Should be Document")
  assert_equals(doc.characterSet, "UTF-8", "characterSet")
  assert_equals(doc.charset, "UTF-8", "charset")
  assert_equals(doc.inputEncoding, "UTF-8", "inputEncoding")
  assert_equals(doc.contentType, contentType, "contentType")
}
