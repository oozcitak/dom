// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-18.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>element.getElementsByClassName(array): "a", "b"</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a,b")
document.body.setAttribute("class", "a,b x")
body(`<div id="log"></div>
  <p id="r" class="a,bx"></p>
  <script class="xa,b"></script>`)

test(function() {
                             assert_array_equals(document.documentElement.getElementsByClassName(["\fa","b\n"]),
                                                 [document.body])
                            })
  
