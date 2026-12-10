// https://github.com/web-platform-tests/wpt/blob/master/domparsing/DOMParser-parseFromString-xml-empty-nodes.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

allowedTypes.forEach(type => {
  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString("<foo><!----></foo>", type);
    assert_equals(doc.documentElement.firstChild.nodeType, Node.COMMENT_NODE);
  }, "Should generate an empty comment node in type " + type);

  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString("<foo><![CDATA[]]></foo>", type);
    assert_equals(doc.documentElement.firstChild.nodeType, Node.CDATA_SECTION_NODE);
  }, "Should generate an empty CDATA Section node in type " + type);
});
