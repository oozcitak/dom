// https://github.com/web-platform-tests/wpt/blob/master/dom/events/Event-constants.html
import { setup, document, Event, head, body } from "../../harness"
import { testConstants } from "../constants"

head(`<title>Event constants</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="../constants.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

var objects;
setup(function() {
  objects = [
    [Event, "Event interface object"],
    [Event.prototype, "Event prototype object"],
    [document.createEvent("Event"), "Event object"],
    [document.createEvent("CustomEvent"), "CustomEvent object"]
  ]
})
testConstants(objects, [
  ["NONE", 0],
  ["CAPTURING_PHASE", 1],
  ["AT_TARGET", 2],
  ["BUBBLING_PHASE", 3]
], "eventPhase")
