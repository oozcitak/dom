// https://github.com/web-platform-tests/wpt/blob/master/dom/events/Event-dispatch-detached-click.html
import { test, async_test, assert_equals, document, head, body } from "../../harness"

head(`<title>Click event on an element not in the document</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var EVENT = "click";
  var TARGET = document.createElement("somerandomelement");
  var t = async_test("Click event can be dispatched to an element that is not in the document.")
  TARGET.addEventListener(EVENT, t.step_func(function(evt) {
    assert_equals(evt.target, TARGET);
    assert_equals(evt.srcElement, TARGET);
    t.done();
  }), true);
  var e = document.createEvent("Event");
  e.initEvent(EVENT, true, true);
  TARGET.dispatchEvent(e);
});
