// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/querySelector-empty-id.html
import { test, assert_equals, head, body } from "../../harness"

head(`<title>querySelectorAll matching empty id attribute</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-parentnode-queryselectorall"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="root">
  <div id=""></div>
  <div id=""></div>
  <div></div>
</div>
<script></script>`)
var root = document.getElementById("root") // port: the element is a page global in HTML

  test(() => {
    assert_equals(root.querySelectorAll("[id]").length, 2);
    assert_equals(root.querySelectorAll("[id='']").length, 2);
  }, "querySelector attribute matching empty id");
