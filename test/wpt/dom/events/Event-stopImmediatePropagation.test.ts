// https://github.com/web-platform-tests/wpt/blob/master/dom/events/Event-stopImmediatePropagation.html
import { setup, done, assert_equals, document, Event, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>Event's stopImmediatePropagation</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-event-stopimmediatepropagation"/><link rel="author" href="mailto:d@domenic.me" title="Domenic Denicola"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="target"></div>

<script></script>`)

"use strict";

setup({ single_test: true });

const target = document.querySelector("#target");

let timesCalled = 0;
target.addEventListener("test", e => {
  ++timesCalled;
  e.stopImmediatePropagation();
  assert_equals(e.cancelBubble, true, "The stop propagation flag must have been set");
});
target.addEventListener("test", () => {
  ++timesCalled;
});

const e = new Event("test");
target.dispatchEvent(e);
assert_equals(timesCalled, 1, "The second listener must not have been called");

done();
