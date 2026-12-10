// https://github.com/web-platform-tests/wpt/blob/master/dom/eventPathRemoved.html
import { test, assert_false, assert_equals, Event, head, body } from "../harness"

head(`<title>Event.path must be removed</title><!-- Note that this duplicates a test in historical.html for the purposes of
     using in the Interop-2022 metric --><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(() => {
    const name = "path";
    assert_false(name in Event.prototype)
    assert_equals(Event.prototype[name], undefined)
    assert_false(name in new Event("test"))
    assert_equals((new Event("test"))[name], undefined)
  }, "Event.prototype should not have property named 'path'")
