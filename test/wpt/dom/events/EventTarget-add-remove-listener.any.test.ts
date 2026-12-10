// https://github.com/web-platform-tests/wpt/blob/master/dom/events/EventTarget-add-remove-listener.any.js
import { test, assert_true, assert_false, Event, EventTarget, addEventListener, removeEventListener } from "../../harness"

// META: title=EventTarget's addEventListener + removeEventListener

"use strict";

function listener(evt) {
  evt.preventDefault();
  return false;
}

test(() => {
  const et = new EventTarget();
  et.addEventListener("x", listener, false);
  let event = new Event("x", { cancelable: true });
  let ret = et.dispatchEvent(event);
  assert_false(ret);

  et.removeEventListener("x", listener);
  event = new Event("x", { cancelable: true });
  ret = et.dispatchEvent(event);
  assert_true(ret);
}, "Removing an event listener without explicit capture arg should succeed");
