// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ParentNode-querySelector-nested-nth-child.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<title>querySelector with nested :nth-child() without tag names</title><meta charset="utf-8"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><!-- Regression test for https://github.com/jsdom/jsdom/issues/3026 -->`)
body(`<main>
  <div> <!-- :nth-child(1) of main -->
    <div> <!-- :nth-child(1) of div -->
      <p>
        <a href="#" id="targetLink">link</a>
      </p>
    </div>
  </div>
</main>

<script></script>`)

"use strict";

test(() => {
  const selector = "main > :nth-child(1) > :nth-child(1) a";
  const expectedLink = document.getElementById("targetLink");
  assert_equals(document.querySelector(selector), expectedLink);
});
