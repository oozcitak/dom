// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-createProcessingInstruction.html
import { head, body } from "../../harness"
import "./Document-createProcessingInstruction"

head(`<meta charset="utf-8"/><title>Document.createProcessingInstruction in HTML documents</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createprocessinginstruction"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-processinginstruction-target"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-characterdata-data"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-ownerdocument"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<div id="log"></div>
<script src="Document-createProcessingInstruction.js"></script>`)


