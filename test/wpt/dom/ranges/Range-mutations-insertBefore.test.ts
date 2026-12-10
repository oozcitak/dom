// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-insertBefore.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testInsertBefore, insertBeforeTests } from "./Range-mutations"

head(`<title>Range mutation tests - insertBefore</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(insertBeforeTests, function(params) { return params[0] + ".insertBefore(" + params[1] + ", " + params[2] + ")" }, testInsertBefore);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
