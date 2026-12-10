// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-detach.html
import { test, document, head, body } from "../../harness"

head(`<title>Range.detach</title><link rel="author" title="Ms2ger" href="mailto:ms2ger@gmail.com"/><meta name="timeout" content="long"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test(function() {
  var r = document.createRange();
  r.detach()
  r.detach()
})
