// https://github.com/web-platform-tests/wpt/blob/master/dom/events/passive-by-default-non-node.html
import { test, assert_true, assert_false, Event, EventTarget, head } from "../../harness"

head(`<meta charset="utf-8"/><title>Default passive event listeners on non-Node event targets</title><link rel="help" href="https://dom.spec.whatwg.org/#default-passive-value"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script></script>`)
"use strict";

const eventTargets = {
  EventTarget: () => new EventTarget(),
  Performance: () => performance
};

for (const [name, createEventTarget] of Object.entries(eventTargets)) {
  test(t => {
    const eventTarget = createEventTarget();
    function listener(event) {
      event.preventDefault();
    }
    eventTarget.addEventListener("wheel", listener);
    t.add_cleanup(() => eventTarget.removeEventListener("wheel", listener));

    const event = new Event("wheel", { cancelable: true });
    const returnValue = eventTarget.dispatchEvent(event);

    assert_true(event.defaultPrevented);
    assert_false(returnValue);
  }, `wheel listeners on ${name} are not passive by default`);
}
