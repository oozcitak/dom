// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-appendData.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testAppendData, appendDataTests } from "./Range-mutations"

head(`<title>Range mutation tests - appendData</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(appendDataTests, function(params) { return params[0] + ".appendData(" + params[1] + ")" }, testAppendData);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
