// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-createCDATASection-xhtml.xhtml
import { test, assert_throws_dom, CDATASection, xmlPage } from "../../harness"
import { test_create } from "./Document-createComment-createTextNode"

const document = xmlPage(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8"/>
  <title>document.createCDATASection</title>
  <link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createcdatasection"/>
  <script src="/resources/testharness.js"></script>
  <script src="/resources/testharnessreport.js"></script>
  <script src="Document-createComment-createTextNode.js"></script>
</head>

<body>
  <script></script>
</body>
</html>`, "application/xhtml+xml")

  "use strict";
  test_create("createCDATASection", CDATASection, 4, "#cdata-section");

  test(() => {
    assert_throws_dom("InvalidCharacterError", () => document.createCDATASection(" ]" + "]>  "));
  }, "Creating a CDATA section containing the string \"]" + "]>\" must throw");
  
