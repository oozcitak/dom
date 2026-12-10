// https://github.com/web-platform-tests/wpt/blob/master/dom/events/event-src-element-nullable.html
import { test, assert_equals, assert_not_equals, document, Event, head, body } from "../../harness"

head(`<meta charset="UTF-8"/><title>Event srcElement should be nullable</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="target"></div>
<script></script>`)

test(() => {
  const event = new Event('test');
  assert_equals(event.srcElement, null);

  const div = document.getElementById('target');
  div.addEventListener('test', e => {
    assert_not_equals(e.srcElement, null)
  });
  div.dispatchEvent(event);
}, 'Event srcElement should be nullable');
