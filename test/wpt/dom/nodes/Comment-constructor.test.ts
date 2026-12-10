// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Comment-constructor.html
import { head, body } from "../../harness"
import { test_constructor } from "./Comment-Text-constructor"

head(`<meta charset="utf-8"/><title>Comment constructor</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-comment"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="Comment-Text-constructor.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test_constructor("Comment");
