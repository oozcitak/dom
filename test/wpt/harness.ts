/**
 * Minimal testharness.js shim so tests ported from web-platform-tests keep their original shape.
 * Ported from https://github.com/web-platform-tests/wpt/tree/23075b0cdb0eddac0af9e66eea004877ddc7d614/domparsing
 */
import { test as nodeTest } from 'node:test'
import assert from 'node:assert'
import $$ from '../TestHelpers'

export const allowedTypes = ["text/xml", "application/xml", "application/xhtml+xml", "image/svg+xml"]

/**
 * Known failures, keyed by WPT test name. They still run but do not fail the suite;
 * remove an entry once the test passes.
 */
const todos: Record<string, string> = {
  "Parsing and serialization of doctype internal subset": "internal subset entities are not expanded",
  "DOMParser: <parsererror> element added on error, <span x:test=\"testing\">1</span>": "undeclared prefix is not an error",
  "DOMParser: <parsererror> element added on error, < span>2</span>": "bad start tag is not an error",
  "DOMParser: <parsererror> element added on error, <span>8</ span>": "bad end tag is not an error",
  "A lone surrogate is replaced with U+FFFD": "lone surrogate is an error instead of U+FFFD",
  "A valid surrogate pair is preserved": "querySelector is not supported",
  "Drop inconsistent xmlns=\"...\" by matching on local name": "xmlns set with setAttribute is kept",
  "Check if the prefix of an attribute is NOT preserved in a case where neither its prefix nor its namespace URI is not already used.": "see w3c/DOM-Parsing#29",
  "[TENTATIVE] check XMLSerializer.serializeToString escapes attribute values for roundtripping": "see w3c/DOM-Parsing#59",
  "Check if start tag serialization does NOT apply the default namespace if its namespace is declared in an ancestor.": "see w3c/DOM-Parsing#52",
  "Check if a prefix bound to an empty namespace URI (\"no namespace\") serialize": "xmlns=\"\" is dropped",
  "Attribute nodes are serialized as the empty string": "throws InvalidStateError",
  "ProcessingInstruction: empty data": "no space before ?> when data is empty",
}
for (const type of allowedTypes) {
  todos["Should return an error document for XML wellformedness errors in type " + type] = "unclosed element is not an error"
  todos["Should return an error document for undefined (HTML) character entities in type " + type] = "undefined entity is kept as text"
}

/** Runs a WPT test with node:test. */
export function test(fn: () => void, name: string): void {
  nodeTest(name, { todo: todos[name] }, fn)
}

export const assert_true = (actual: any, msg?: string) => assert.strictEqual(actual, true, msg)
export const assert_false = (actual: any, msg?: string) => assert.strictEqual(actual, false, msg)
export const assert_equals = (actual: any, expected: any, msg?: string) => assert.strictEqual(actual, expected, msg)
export const assert_not_equals = (actual: any, expected: any, msg?: string) => assert.notStrictEqual(actual, expected, msg)
export const assert_in_array = (actual: any, expected: any[], msg?: string) =>
  assert.ok(expected.includes(actual), msg ?? `${JSON.stringify(actual)} not in ${JSON.stringify(expected)}`)

// browser globals the tests use; `document` is an HTML document like the page hosting a WPT test
export const document: any = $$.dom.createHTMLDocument()
export const DOMParser: any = $$.DOMParser
export const XMLSerializer: any = $$.XMLSerializer
export const Document: any = $$.Document
export const XMLDocument: any = $$.XMLDocument
export const DocumentFragment: any = $$.DocumentFragment
export const Node: any = $$.Node

/** WPT's checkMetadata, without the URL checks (they depend on the hosting page) and `location` (an HTML-only attribute). */
export function checkMetadata(doc: any, contentType: string): void {
  assert_true(doc instanceof Document, "Should be Document")
  assert_equals(doc.characterSet, "UTF-8", "characterSet")
  assert_equals(doc.charset, "UTF-8", "charset")
  assert_equals(doc.inputEncoding, "UTF-8", "inputEncoding")
  assert_equals(doc.contentType, contentType, "contentType")
}
