// https://github.com/web-platform-tests/wpt/blob/master/dom/events/Event-type.html
import { test, assert_equals, document, Event, head, body } from "../../harness"

head(`<title>Event.type</title><link rel="author" title="Ms2ger" href="mailto:Ms2ger@gmail.com"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-event-type"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var e = document.createEvent("Event")
  assert_equals(e.type, "");
}, "Event.type should initially be the empty string");
test(function() {
  var e = document.createEvent("Event")
  e.initEvent("foo", false, false)
  assert_equals(e.type, "foo")
}, "Event.type should be initialized by initEvent");
test(function() {
  var e = new Event("bar")
  assert_equals(e.type, "bar")
}, "Event.type should be initialized by the constructor");
