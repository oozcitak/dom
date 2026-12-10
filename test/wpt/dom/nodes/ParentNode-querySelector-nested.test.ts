// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelector-nested.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<title>querySelector on multi-level query selecting</title><meta charset="utf-8"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/#3928 -->`)
body(`<div>
  <span id="span1">Actions</span>
  <ul>
    <li>
      <a href="/">
        <span id="span2">Link</span>
      </a>
    </li>
  </ul>
</div>

<script></script>`)

"use strict";

test(() => {
  const target = document.getElementById("span2");
  const anchor = document.querySelector("a");
  const span = anchor.querySelector("span");
  assert_equals(span, target);
});
