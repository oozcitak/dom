// https://github.com/web-platform-tests/wpt/blob/master/domparsing/DOMParser-parseFromString-xml-CDATA.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

allowedTypes.forEach(type => {
  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString(`<foo><![CDATA[> < " and &]]></foo>`, type);
    assert_true(doc instanceof Document, "Should be Document");
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, null);
    assert_equals(doc.documentElement.localName, "foo");
    assert_equals(doc.documentElement.tagName, "foo");

    assert_equals(doc.documentElement.childNodes.length, 1);
    assert_equals(doc.documentElement.childNodes[0].nodeName, "#cdata-section");
    assert_equals(doc.documentElement.childNodes[0].nodeType, 4);

    assert_equals(doc.documentElement.textContent, "> < \" and &");

  }, "Should parse reserved characters within a CDATA section in type " + type);

  test(() => {
    const p = new DOMParser();
    const doc = p.parseFromString(`<foo ID="8">
  <![CDATA[<p class="red"><span class="big">HTML in CDATA.</span></p>]]></foo>`, type);
    assert_true(doc instanceof Document, "Should be Document");
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, null);
    assert_equals(doc.documentElement.localName, "foo");
    assert_equals(doc.documentElement.tagName, "foo");

    assert_equals(doc.documentElement.childNodes.length, 2);
    assert_equals(doc.documentElement.childNodes[0].nodeName, "#text");
    assert_equals(doc.documentElement.childNodes[0].nodeType, 3);
    assert_equals(doc.documentElement.childNodes[1].nodeName, "#cdata-section");
    assert_equals(doc.documentElement.childNodes[1].nodeType, 4);

    assert_equals(
      doc.documentElement.textContent,
      "\n  <p class=\"red\"><span class=\"big\">HTML in CDATA.</span></p>"
    );

  }, "Should parse HTML within a CDATA section in type " + type);
});
