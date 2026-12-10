// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Node-cloneNode-document-allow-declarative-shadow-roots.window.js
import { test, assert_true, assert_equals, document } from "../../harness"

"use strict";

test(() => {
  const doc = document.cloneNode(document);
  doc.write('<div><template shadowrootmode=open>test</template></div>');
  assert_true(!!doc.body.firstChild.shadowRoot);
  assert_equals(doc.body.firstChild.shadowRoot.textContent, "test");
}, "cloneNode() and document's allow declarative shadow roots");
