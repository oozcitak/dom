// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-implementation.html
import { test, assert_true, assert_equals, assert_not_equals, document, DOMImplementation, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>Document.implementation</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-implementation"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var implementation = document.implementation;
  assert_true(implementation instanceof DOMImplementation,
              "implementation should implement DOMImplementation");
  assert_equals(document.implementation, implementation);
}, "Getting implementation off the same document");

test(function() {
  var doc = document.implementation.createHTMLDocument();
  assert_not_equals(document.implementation, doc.implementation);
}, "Getting implementation off different documents");
