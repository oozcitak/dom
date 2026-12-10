// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-getElementsByTagNameNS.html
import { document, head, body } from "../../harness"
import { test_getElementsByTagNameNS } from "./Document-Element-getElementsByTagNameNS"

head(`<meta charset="utf-8"/><title>Document.getElementsByTagNameNS</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-getelementsbytagnamens"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="Document-Element-getElementsByTagNameNS.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test_getElementsByTagNameNS(document, document.body);
