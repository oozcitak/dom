// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelectors-space-and-dash-attribute-value.html
import { test, assert_equals, assert_array_equals, document, head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>querySelector(All) must work for attribute values that contain spaces and dashes</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/2542 -->`)
body(`<a title="test with - dash and space" id="testme">Test One</a>

<script></script>`)

"use strict";
const el = document.getElementById("testme");

test(() => {
  assert_equals(document.querySelector("a[title='test with - dash and space']"), el);
}, "querySelector");

test(() => {
  assert_array_equals(document.querySelectorAll("a[title='test with - dash and space']"), [el]);
}, "querySelectorAll");
