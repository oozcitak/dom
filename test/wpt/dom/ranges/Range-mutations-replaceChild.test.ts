// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-replaceChild.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testReplaceChild, replaceChildTests } from "./Range-mutations"

head(`<title>Range mutation tests - replaceChild</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(replaceChildTests, function(params) { return params[0] + ".replaceChild(" + params[1] + ", " + params[2] + ")" }, testReplaceChild);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
