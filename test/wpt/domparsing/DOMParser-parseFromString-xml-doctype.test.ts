// https://github.com/web-platform-tests/wpt/blob/master/domparsing/DOMParser-parseFromString-xml-doctype.html
import { test, assert_true, assert_false, assert_equals, assert_not_equals, assert_in_array, document, DOMParser, XMLSerializer, Document, XMLDocument, DocumentFragment, Node, allowedTypes, checkMetadata } from "../harness"

test(function () {
  var doc = new DOMParser().parseFromString('<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN"><html><div id="test"/></html>', 'application/xhtml+xml');
  var div = doc.getElementById('test');
  assert_equals(div, null); // If null, then this was a an error document (didn't parse the input successfully)
}, "Doctype parsing of System Id must fail on ommitted value");

test(function () {
  var doc = new DOMParser().parseFromString('<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" ""><html><div id="test"/></html>', 'application/xhtml+xml');
  var div = doc.getElementById('test');
  assert_not_equals(div, null); // If found, then the DOMParser didn't generate an error document
}, "Doctype parsing of System Id can handle empty string");

test(function () {
  var doc = new DOMParser().parseFromString('<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "x"><html><div id="test"/></html>', 'application/xhtml+xml');
  var div = doc.getElementById('test');
  assert_not_equals(div, null);
}, "Doctype parsing of System Id can handle a quoted value");
