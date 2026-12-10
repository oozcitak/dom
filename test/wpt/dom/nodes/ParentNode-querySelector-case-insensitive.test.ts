// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelector-case-insensitive.html
import { test, assert_equals, assert_array_equals, document, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>querySelector(All) must work with the i and *= selectors</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/2551 -->`)
body(`<input name="User" id="testInput"/>

<script></script>`)

"use strict";
const input = document.getElementById("testInput");

test(() => {
  assert_equals(document.querySelector("input[name*=user i]"), input);
}, "querySelector");

test(() => {
  assert_array_equals(document.querySelectorAll("input[name*=user i]"), [input]);
}, "querySelectorAll");
