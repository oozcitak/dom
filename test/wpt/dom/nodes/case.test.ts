// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/case.html
import { head, body } from "../../harness"

head(`<meta charset="utf-8"/><title>Tests for case-sensitivity in APIs</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createelement"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createelementns"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-getelementsbytagname"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-getelementsbytagnamens"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-setattribute"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-setattributens"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-hasattribute"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-hasattributens"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-getelementsbytagname"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-element-getelementsbytagnamens"/><script></script><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="case.js"></script>`)
body(`<div id="log"></div>`)

var is_html = true;
(globalThis as any).is_html = is_html // port: a page-level variable read by case.js, which runs after it
require("./case")
