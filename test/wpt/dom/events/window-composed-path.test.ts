// https://github.com/web-platform-tests/wpt/blob/master/dom/events/window-composed-path.html
import { test, assert_array_equals, Event, window, head, body } from "../../harness"

head(`<title>Window: Event.composedPath()</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<script></script>`)

test(() => {
  const target = window;
  const event = new Event("foo");

  function listener(e) {
    assert_array_equals(e.composedPath(), [target]);
  }
  target.addEventListener("foo", listener);
  target.dispatchEvent(event);
  assert_array_equals(event.composedPath(), []);
}, "window target has an empty path after dispatch");
