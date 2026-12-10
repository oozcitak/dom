// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-08.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(): multiple classes</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.body.setAttribute("class", "a")
body(`<div id="log"></div>
  <script></script>`)

   test(function() {
    assert_array_equals(document.getElementsByClassName("a\fa"), [document.body]);
   });
  
