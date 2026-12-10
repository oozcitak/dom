// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelector-last-child-combinator.html
import { test, assert_equals, assert_not_equals, document, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>querySelector with :last-child, child combinator, and attribute selector</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/972 -->`)
body(`<div id="container">
  <div><span title="title text">text</span></div>
</div>

<script></script>`)

"use strict";

test(() => {
  const container = document.getElementById("container");
  const span = container.querySelector("div:last-child > span[title]");
  assert_not_equals(span, null);
  assert_equals(span.textContent, "text");
}, "div:last-child > span[title] should match");
