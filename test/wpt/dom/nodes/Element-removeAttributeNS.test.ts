// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Element-removeAttributeNS.html
import { test, assert_equals, document, head, body } from "../../harness"
import { attr_is } from "./attributes"

head(`<title>Element.removeAttributeNS</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="attributes.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

var XML = "http://www.w3.org/XML/1998/namespace"

test(function() {
  var el = document.createElement("foo")
  el.setAttributeNS(XML, "a:bb", "pass")
  attr_is(el.attributes[0], "pass", "bb", XML, "a", "a:bb")
  el.removeAttributeNS(XML, "a:bb")
  assert_equals(el.attributes.length, 1)
  attr_is(el.attributes[0], "pass", "bb", XML, "a", "a:bb")
}, "removeAttributeNS should take a local name.")
