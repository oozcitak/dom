// https://github.com/web-platform-tests/wpt/blob/master/dom/events/event-global-set-before-handleEvent-lookup.window.js
import { test, assert_equals, Event, EventTarget, window } from "../../harness"

// https://dom.spec.whatwg.org/#concept-event-listener-inner-invoke (steps 8.2 - 12)
// https://webidl.spec.whatwg.org/#call-a-user-objects-operation (step 10.1)

test(() => {
  const eventTarget = new EventTarget;

  let currentEvent;
  eventTarget.addEventListener("foo", {
    get handleEvent() {
      currentEvent = window.event;
      return () => {};
    }
  });

  const event = new Event("foo");
  eventTarget.dispatchEvent(event);

  assert_equals(currentEvent, event);
}, "window.event is set before 'handleEvent' lookup");
