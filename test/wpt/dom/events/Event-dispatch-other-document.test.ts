// https://github.com/web-platform-tests/wpt/blob/master/dom/events/Event-dispatch-other-document.html
import { test, assert_true, assert_false, assert_equals, document, Event, head, body } from "../../harness"

head(`<title>Custom event on an element in another document</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var doc = document.implementation.createHTMLDocument("Demo");
  var element = doc.createElement("div");
  var called = false;
  element.addEventListener("foo", this.step_func(function(ev) {
    assert_false(called);
    called = true;
    assert_equals(ev.target, element);
    assert_equals(ev.srcElement, element);
  }));
  doc.body.appendChild(element);

  var event = new Event("foo");
  element.dispatchEvent(event);
  assert_true(called);
});
