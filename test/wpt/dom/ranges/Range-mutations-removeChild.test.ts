// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-removeChild.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testRemoveChild, removeChildTests } from "./Range-mutations"

head(`<title>Range mutation tests - removeChild</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(removeChildTests, function(params) { return params[0] + ".parentNode.removeChild(" + params[0] + ")" }, testRemoveChild);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
