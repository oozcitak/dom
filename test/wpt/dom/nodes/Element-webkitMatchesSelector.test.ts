// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/Element-webkitMatchesSelector.html
import { async_test, document, head, body } from "../../harness"
import "./ParentNode-querySelector-All-content" // port: the page the iframe loads
import "./selectors"
import "./ParentNode-querySelector-All"
import "./Element-matches"
import { init } from "./Element-matches-init"

head(`<meta charset="UTF-8"/><title>Selectors-API Level 2 Test Suite: HTML with Selectors Level 3</title><!-- Selectors API Test Suite Version 3 --><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script><script src="/dom/nodes/selectors.js"></script><script src="/dom/nodes/ParentNode-querySelector-All.js"></script><script src="Element-matches.js"></script><script src="Element-matches-init.js"></script><style>iframe { visibility: hidden; position: absolute; }</style>`)
body(`<div id="log">This test requires JavaScript.</div>

<script></script>`)

  async_test(function() {
    var frame = document.createElement("iframe");
    frame.onload = this.step_func_done(e => init(e, "webkitMatchesSelector" ));
    frame.src = "/dom/nodes/ParentNode-querySelector-All-content.html#target";
    document.body.appendChild(frame);
  });
