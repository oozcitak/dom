// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-01.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(): simple</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a")
document.body.setAttribute("class", "a")
body(`<div id="log"></div>
  <script></script>`)

 test(function() {assert_array_equals(document.getElementsByClassName("\ta\n"),
                                                [document.documentElement, document.body])}) 
