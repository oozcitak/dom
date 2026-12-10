// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/CharacterData-remove.html
import { setup, document, head, body } from "../../harness"
import { testRemove } from "./ChildNode-remove"

head(`<meta charset="utf-8"/><title>CharacterData.remove</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-childnode-remove"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="ChildNode-remove.js"></script>`)
body(`<div id="log"></div>
<script></script>`)

var text, text_parent,
    comment, comment_parent,
    pi, pi_parent;
setup(function() {
  text = document.createTextNode("text");
  text_parent = document.createElement("div");
  comment = document.createComment("comment");
  comment_parent = document.createElement("div");
  pi = document.createProcessingInstruction("foo", "bar");
  pi_parent = document.createElement("div");
});
testRemove(text, text_parent, "text");
testRemove(comment, comment_parent, "comment");
testRemove(pi, pi_parent, "PI");
