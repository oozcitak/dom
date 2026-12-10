// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Element-remove.html
import { setup, document, head, body } from "../../harness"
import { testRemove } from "./ChildNode-remove"

head(`<meta charset="utf-8"/><title>Element.remove</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-childnode-remove"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="ChildNode-remove.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

var node, parentNode;
setup(function() {
  node = document.createElement("div");
  parentNode = document.createElement("div");
});
testRemove(node, parentNode, "element");
