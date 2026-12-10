// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-insertData.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testInsertData, insertDataTests } from "./Range-mutations"

head(`<title>Range mutation tests - insertData</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(insertDataTests, function(params) { return params[0] + ".insertData(" + params[1] + ", " + params[2] + ")" }, testInsertData);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
