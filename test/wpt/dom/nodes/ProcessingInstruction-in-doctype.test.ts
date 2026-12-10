// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/ProcessingInstruction-in-doctype.xhtml
import { test, assert_equals, Node, xmlPage } from "../../harness"

const document = xmlPage(`<!DOCTYPE html [<?x y?>]><html xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <title>XML: Processing instruction in doctype internal subset</title>
    <script src="/resources/testharness.js"></script>
    <script src="/resources/testharnessreport.js"></script>
  </head>
  <body>
    <script></script>
  </body>
</html>`, "application/xhtml+xml")

      test(() => {
        assert_equals(document.documentElement.previousSibling, document.firstChild);
        assert_equals(document.firstChild.nodeType, Node.DOCUMENT_TYPE_NODE);
      });
    
