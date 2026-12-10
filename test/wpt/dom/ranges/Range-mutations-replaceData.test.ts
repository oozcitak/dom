// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-replaceData.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testReplaceData, replaceDataTests } from "./Range-mutations"

head(`<title>Range mutation tests - replaceData</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(replaceDataTests, function(params) { return params[0] + ".replaceData(" + params[1] + ", " + params[2] + ", " + params[3] + ")" }, testReplaceData);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
