// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-constructor.html
import { test, assert_true, assert_equals, document, Range, head, body } from "../../harness"

head(`<title>Range constructor test</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script></script>`)

"use strict";

test(function() {
    var range = new Range();
    assert_equals(range.startContainer, document, "startContainer");
    assert_equals(range.endContainer, document, "endContainer");
    assert_equals(range.startOffset, 0, "startOffset");
    assert_equals(range.endOffset, 0, "endOffset");
    assert_true(range.collapsed, "collapsed");
    assert_equals(range.commonAncestorContainer, document,
                  "commonAncestorContainer");
});
