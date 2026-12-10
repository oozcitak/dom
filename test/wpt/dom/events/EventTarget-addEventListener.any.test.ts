// https://github.com/web-platform-tests/wpt/blob/master/dom/events/EventTarget-addEventListener.any.js
import { test, assert_equals, EventTarget } from "../../harness"

// META: title=EventTarget.addEventListener

// Step 1.
test(function() {
  const et = new EventTarget();
  assert_equals(et.addEventListener("x", null, false), undefined);
  assert_equals(et.addEventListener("x", null, true), undefined);
  assert_equals(et.addEventListener("x", null), undefined);
}, "Adding a null event listener should succeed");
