// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ProcessingInstruction-escapes-1.xhtml
import { test, assert_true, assert_equals, ProcessingInstruction, xmlPage } from "../../harness"

const document = xmlPage(`<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet href="support/style.css" type="text/css"?>
<?xml-stylesheet href="data:text/css,&#x41;&amp;&apos;" type="text/css"?>
<?xml-stylesheet href="data:text/css,&#65;&amp;&apos;" type="text/css"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
<title>ProcessingInstruction numeric escapes</title>
<link rel="help" href="https://dom.spec.whatwg.org/#dom-processinginstruction-target"/>
<link rel="help" href="https://dom.spec.whatwg.org/#dom-characterdata-data"/>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
</head>
<body>
<div id="log"/>
<script></script>
</body>
</html>`, "application/xhtml+xml")

test(function() {
  var pienc = document.firstChild.nextSibling;
  assert_true(pienc instanceof ProcessingInstruction)
  assert_equals(pienc.target, "xml-stylesheet")
  assert_equals(pienc.data, 'href="data:text/css,&#x41;&amp;&apos;" type="text/css"')
  assert_equals(pienc.sheet.href, "data:text/css,A&'");

  pienc = pienc.nextSibling;
  assert_true(pienc instanceof ProcessingInstruction)
  assert_equals(pienc.target, "xml-stylesheet")
  assert_equals(pienc.data, 'href="data:text/css,&#65;&amp;&apos;" type="text/css"')
  assert_equals(pienc.sheet.href, "data:text/css,A&'");
})
