// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-17.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(array): "b a"</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.body.setAttribute("class", "a b")
body(`<div id="log"></div>
  <script></script>`)

test(function() {
                 assert_array_equals(document.getElementsByClassName(["b a"]), [document.body]);
          })
 
