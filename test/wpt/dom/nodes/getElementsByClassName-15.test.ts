// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-15.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(array): "a\\n"</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "a\nb")
document.body.setAttribute("class", "a\n")
body(`<div id="log"></div>
  <script></script>`)

test(function () {
                 assert_array_equals(document.getElementsByClassName(["a\n"]),
                                    [document.documentElement, document.body]);
          })
 
