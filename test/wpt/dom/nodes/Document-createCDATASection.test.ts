// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-createCDATASection.html
import { setup, done, assert_throws_dom, document, head } from "../../harness"

head(`<meta charset="utf-8"/><title>document.createCDATASection must throw in HTML documents</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createcdatasection"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script></script>`)
"use strict";

setup({ single_test: true });

assert_throws_dom("NotSupportedError", () => document.createCDATASection("foo"));

done();
