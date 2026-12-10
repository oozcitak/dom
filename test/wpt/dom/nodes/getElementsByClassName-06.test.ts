// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-06.htm
import { test, assert_array_equals, document, head, body } from "../../harness"

head(`<title>document.getElementsByClassName(): adding element with class</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.body.setAttribute("class", "a")
body(`<div id="log"></div>
  <script></script>`)

   test(function() {
          var collection = document.getElementsByClassName("a");
          var ele = document.createElement("foo");
          ele.setAttribute("class", "a");
          document.body.appendChild(ele);
          assert_array_equals(collection, [document.body, ele]);
        })
  
