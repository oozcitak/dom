// https://github.com/web-platform-tests/wpt/blob/master/domparsing/DOMParser-parseFromString-xml.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

allowedTypes.forEach(function(type) {
  test(function() {
    var p = new DOMParser();
    var doc = p.parseFromString("<foo/>", type);
    assert_true(doc instanceof Document, "Should be Document");
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, null);
    assert_equals(doc.documentElement.localName, "foo");
    assert_equals(doc.documentElement.tagName, "foo");
  }, "Should parse correctly in type " + type);

  test(function() {
    var p = new DOMParser();
    var doc = p.parseFromString("<foo/>", type);
    assert_false(doc instanceof XMLDocument, "Should not be XMLDocument");
  }, "XMLDocument interface for correctly parsed document with type " + type);

  test(function() {
    var p = new DOMParser();
    var doc = p.parseFromString("<foo>", type);
    checkMetadata(doc, type);
    assert_equals(doc.documentElement.namespaceURI, "http://www.mozilla.org/newlayout/xml/parsererror.xml");
    assert_equals(doc.documentElement.localName, "parsererror");
    assert_equals(doc.documentElement.tagName, "parsererror");
  }, "Should return an error document for XML wellformedness errors in type " + type);

  test(function() {
    var p = new DOMParser();
    var doc = p.parseFromString("<foo>", type);
    assert_false(doc instanceof XMLDocument, "Should not be XMLDocument");
  }, "XMLDocument interface for incorrectly parsed document with type " + type);

  test(function() {
    var p = new DOMParser();
    var doc = p.parseFromString(`
      <html>
        <head></head>
        <body>
          <script>document.x = 5;<\/script>
          <noscript><p>test1</p><p>test2</p></noscript>
        </body>
      </html>`
    , type);

    assert_equals(doc.x, undefined, "script must not be executed on the inner document");
    assert_equals(document.x, undefined, "script must not be executed on the outer document");

    const body = doc.documentElement.children[1];
    assert_equals(body.localName, "body");
    assert_equals(body.children[1].localName, "noscript");
    assert_equals(body.children[1].children.length, 2);
    assert_equals(body.children[1].children[0].localName, "p");
    assert_equals(body.children[1].children[1].localName, "p");
  }, "scripting must be disabled with type " + type);
});
