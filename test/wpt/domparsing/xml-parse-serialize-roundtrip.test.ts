// https://github.com/web-platform-tests/wpt/blob/master/domparsing/xml-parse-serialize-roundtrip.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

function runTest(xmlString: string, testName: string) {
  test(() => {
    const xmlDoc = (new DOMParser()).parseFromString(xmlString, 'text/xml');
    const result = (new XMLSerializer()).serializeToString(xmlDoc);
    assert_equals(result, xmlString);
  }, `DOMParser and XMLSerializer should round trip with CDATA sections: ${testName}`);
}

runTest(
  `<root><![CDATA[
${'12345678901234567890123456789012345678901234567890123456789012345678901234567890\n'.repeat(11)}]]></root>`,
  'large CDATA');

runTest(
  '<root><htmlDefn><![CDATA[<div><![CDATA[  Just Rubbish Data $#$^#^$ ]]]]><![CDATA[></div><div></div>]]></htmlDefn></root>',
  'multiple CDATAs');
