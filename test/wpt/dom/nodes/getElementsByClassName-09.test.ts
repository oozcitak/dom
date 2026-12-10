// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-09.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(): case sensitive</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a A")
document.body.setAttribute("class", "a a")
body(`<div id="log"></div>
  <script></script>`)

test(function() {
                 assert_array_equals(document.getElementsByClassName("A a"), [document.documentElement])
               })
  
