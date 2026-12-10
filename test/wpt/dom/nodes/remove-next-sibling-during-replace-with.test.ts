// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/remove-next-sibling-during-replace-with.html
import { test, assert_equals, document, head, body } from "../../harness"

head(`<meta name="author" title="Ryosuke Niwa" href="mailto:rniwa@webkit.org"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="container"><div id="target"></div><b></b></div>
<template><span>New </span><script></script><span>content</span></template>

<script></script>`)
var target = document.getElementById("target") // port: the element is a page global in HTML

document.querySelector('b').remove();
    test(() => {
        target.replaceWith(document.querySelector('template').content.cloneNode(true));
        container.querySelector('script').remove();
        assert_equals(container.innerHTML, '<span>New </span><span>content</span>');
    });
