// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/DocumentType-literal.html
import { test, assert_true, assert_equals, document, DocumentType, head, body } from "../../harness"

head(`<title>DocumentType literals</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-documenttype-name"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-documenttype-publicid"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-documenttype-systemid"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var doctype = document.firstChild;
  assert_true(doctype instanceof DocumentType)
  assert_equals(doctype.name, "html")
  assert_equals(doctype.publicId, 'STAFF')
  assert_equals(doctype.systemId, 'staffNS.dtd')
})
