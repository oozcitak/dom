// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Element-childElementCount-dynamic-remove.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>Dynamic Removal of Elements</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<h1>Test of Dynamic Removal of Elements</h1>
<div id="log"></div>
<p id="parentEl">The result of this test is
<span id="first_element_child" style="font-weight:bold;">unknown.</span><span id="last_element_child"> </span></p>
<script></script>`)

test(function() {
  var parentEl = document.getElementById("parentEl");
  var lec = parentEl.lastElementChild;
  parentEl.removeChild(lec);
  assert_equals(parentEl.childElementCount, 1)
})
