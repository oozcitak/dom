// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Element-closest-null-selectors.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<title>element.closest() with #null and .null selectors</title><meta charset="utf-8"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/3466 -->`)
body(`<p id="testP">Some text</p>

<script></script>`)

"use strict";

test(() => {
  const p = document.getElementById("testP");
  assert_equals(p.closest("#null"), null);
}, "element.closest('#null') should return null");

test(() => {
  const p = document.getElementById("testP");
  assert_equals(p.closest(".null"), null);
}, "element.closest('.null') should return null");
