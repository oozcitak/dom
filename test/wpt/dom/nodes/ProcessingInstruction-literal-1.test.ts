// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ProcessingInstruction-literal-1.xhtml
import { test, assert_equals, xmlPage } from "../../harness"

const document = xmlPage(`<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
<title>&lt;?xml?> is not a ProcessingInstruction</title>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
</head>
<body>
<div id="log"/>
<script></script>
</body>
</html>`, "application/xhtml+xml")

test(function() {
  assert_equals(document.firstChild, document.documentElement)
})
