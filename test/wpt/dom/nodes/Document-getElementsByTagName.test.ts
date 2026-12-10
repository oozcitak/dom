// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-getElementsByTagName.html
import { document, head, body } from "../../harness"
import { test_getElementsByTagName } from "./Document-Element-getElementsByTagName"

head(`<meta charset="utf-8"/><title>Document.getElementsByTagName</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-getelementsbytagname"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="Document-Element-getElementsByTagName.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test_getElementsByTagName(document, document.body);
