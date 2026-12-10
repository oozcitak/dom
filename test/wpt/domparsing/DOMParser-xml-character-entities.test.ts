// https://github.com/web-platform-tests/wpt/blob/master/domparsing/DOMParser-xml-character-entities.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

allowedTypes.forEach(type => {
  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString("<foo>&amp;<bar>&#215;</bar></foo>", type);
    assert_true(doc instanceof Document, "Should be Document");
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, null);
    assert_equals(doc.documentElement.localName, "foo");
    assert_equals(doc.documentElement.tagName, "foo");
  }, "Should parse XML character entities correctly in type " + type);

  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString("<foo>&times;<bar>&#215;</bar></foo>", type);
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, "http://www.mozilla.org/newlayout/xml/parsererror.xml");
    assert_equals(doc.documentElement.localName, "parsererror");
    assert_equals(doc.documentElement.tagName, "parsererror");
  }, "Should return an error document for undefined (HTML) character entities in type " + type);
});
