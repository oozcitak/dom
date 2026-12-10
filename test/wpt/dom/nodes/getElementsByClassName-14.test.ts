// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-14.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<!-- quirks mode --><title>document.getElementsByClassName(): case-insensitive (quirks mode)</title><link rel="help" href="https://dom.spec.whatwg.org/#concept-getelementsbyclassname"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a A")
document.body.setAttribute("class", "a a")
body(`<div id="log"></div>
  <div class="k"></div>
  <div class="K"></div>
  <div class="K" id="kelvin"></div>
  <script></script>`)

test(function() {
  assert_array_equals(document.getElementsByClassName("A a"),
                      [document.documentElement, document.body]);
})

test(function() {
  assert_array_equals(document.getElementsByClassName("\u212a"),
                      [document.getElementById("kelvin")]);
}, 'Unicode-case should be sensitive even in quirks mode.');
  
