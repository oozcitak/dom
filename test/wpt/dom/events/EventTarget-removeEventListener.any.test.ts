// https://github.com/web-platform-tests/wpt/blob/master/dom/events/EventTarget-removeEventListener.any.js
import { test, assert_equals, EventTarget } from "../../harness"

// META: title=EventTarget.removeEventListener

// Step 1.
test(function() {
  assert_equals(globalThis.removeEventListener("x", null, false), undefined);
  assert_equals(globalThis.removeEventListener("x", null, true), undefined);
  assert_equals(globalThis.removeEventListener("x", null), undefined);
}, "removing a null event listener should succeed");
