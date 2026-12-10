// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Node-parentNode.html
import { test, async_test, assert_equals, document, head, body } from "../../harness"

head(`<title>Node.parentNode</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>
<iframe id="a" src="Node-parentNode-iframe.html" onload="testIframe(this)"></iframe>`)

// XXX need to test for more node types
test(function() {
  assert_equals(document.parentNode, null)
}, "Document")
test(function() {
  assert_equals(document.doctype.parentNode, document)
}, "Doctype")
test(function() {
  assert_equals(document.documentElement.parentNode, document)
}, "Root element")
test(function() {
  var el = document.createElement("div")
  assert_equals(el.parentNode, null)
  document.body.appendChild(el)
  assert_equals(el.parentNode, document.body)
}, "Element")
var t = async_test("Removed iframe");
document.getElementById("a").onload = function () { testIframe(this) } // port: the onload attribute
function testIframe(iframe) {
  t.step(function() {
    var doc = iframe.contentDocument;
    iframe.parentNode.removeChild(iframe);
    assert_equals(doc.firstChild.parentNode, doc);
  });
  t.done();
}
