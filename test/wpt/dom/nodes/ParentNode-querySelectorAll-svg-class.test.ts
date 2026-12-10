// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelectorAll-svg-class.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<title>Selecting a svg element with a class selector</title><meta charset="utf-8"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/2114 -->`)
body(`<div class="test">
</div>
<svg class="test">
</svg>

<script></script>`)

"use strict";
test(() => {
  assert_equals(document.querySelectorAll("svg.test").length, 1);
});
