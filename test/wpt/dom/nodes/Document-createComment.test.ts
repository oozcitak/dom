// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Document-createComment.html
import { Comment, head, body } from "../../harness"
import { test_create } from "./Document-createComment-createTextNode"

head(`<meta charset="utf-8"/><title>Document.createComment</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-createcomment"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-ownerdocument"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-characterdata-data"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-nodevalue"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-textcontent"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-characterdata-length"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-nodetype"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-haschildnodes"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-childnodes"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-firstchild"/><link rel="help" href="https://dom.spec.whatwg.org/#dom-node-lastchild"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="Document-createComment-createTextNode.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

test_create("createComment", Comment, 8, "#comment");
