// https://github.com/web-platform-tests/wpt/blob/master/dom/collections/HTMLCollection-iterator.html
import { test, assert_true, assert_false, assert_equals, document, head, body } from "../../harness"

head(`<meta charset="utf-8"/><link rel="help" href="https://dom.spec.whatwg.org/#interface-htmlcollection"/><link rel="help" href="https://webidl.spec.whatwg.org/#es-iterator"/><title>HTMLCollection @@iterator Test</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<p id="1"></p>
<p id="2"></p>
<p id="3"></p>
<p id="4"></p>
<p id="5"></p>
<script></script>`)

"use strict";

const paragraphs = document.getElementsByTagName("p");

test(() => {
  assert_true("length" in paragraphs);
}, "HTMLCollection has length method.");

test(() => {
  assert_false("values" in paragraphs);
}, "HTMLCollection does not have iterable's values method.");

test(() => {
  assert_false("entries" in paragraphs);
}, "HTMLCollection does not have iterable's entries method.");

test(() => {
  assert_false("forEach" in paragraphs);
}, "HTMLCollection does not have iterable's forEach method.");

test(() => {
  assert_true(Symbol.iterator in paragraphs);
}, "HTMLCollection has Symbol.iterator.");

test(() => {
  const ids = "12345";
  let idx = 0;
  for (const element of paragraphs) {
    assert_equals(element.getAttribute("id"), ids[idx++]);
  }
}, "HTMLCollection is iterable via for-of loop.");
