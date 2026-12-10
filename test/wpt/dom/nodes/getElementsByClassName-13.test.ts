// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-13.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>element.getElementsByClassName(): adding an element</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a")
document.body.setAttribute("class", "a")
body(`<div id="log"></div>
  <script></script>`)

test(function() {
                 var collection = document.body.getElementsByClassName("a");
                 var ele = document.createElement("x-y-z");
                 ele.className = "a";
                 document.body.appendChild(ele);
                 assert_array_equals(collection, [ele]);
               })
  
