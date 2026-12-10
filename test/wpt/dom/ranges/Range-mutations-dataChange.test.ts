// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-mutations-dataChange.html
import { head, body } from "../../harness"
import "../common"
import { doTests, testDataChange, dataChangeTests } from "./Range-mutations"

head(`<title>Range mutation tests - update data by IDL attributes</title><link rel="author" title="Aryeh Gregor" href="ayg@aryeh.name"/><meta name="timeout" content="long"/>`)
body(`<div id="log"></div>
<script src="/resources/testharness.js"></script>
<script src="/resources/testharnessreport.js"></script>
<script src="../common.js"></script>
<script src="Range-mutations.js"></script>
<script></script>`)

doTests(dataChangeTests, function(params) { return params[0] + "." + eval(params[1]) + " " + eval(params[2]) + ' ' + params[3] }, testDataChange);
// not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
