// https://github.com/web-platform-tests/wpt/blob/master/dom/events/non-cancelable-when-passive/generic-events-stay-cancelable.html
import { async_test, assert_true, Event, EventTarget, head } from "../../../harness"

head(`<meta charset="utf-8"/><title></title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script></script>`)
async_test((t) => {
    const et = new EventTarget();
    et.addEventListener('test', t.step_func_done((e) => {
        assert_true(e.cancelable);
    }), {passive: true});
    et.dispatchEvent(new Event('test', {cancelable: true}));
}, "A generic event with only passive listeners remains cancelable");
