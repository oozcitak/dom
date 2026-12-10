// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/NodeList-static-length-getter-tampered-indexOf-3.html
import { test, assert_equals, NodeList, head, body } from "../../harness"
import { makeStaticNodeList, arrayIndexOfNodeList } from "./support/NodeList-static-length-tampered"

head(`<meta charset="utf-8"/><meta name="timeout" content="long"/><title>NodeList (static collection) "length" getter tampered (Array.prototype.indexOf)</title><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
body(`<script src="support/NodeList-static-length-tampered.js"></script>
<script></script>`)

test(() => {
    const nodeList = makeStaticNodeList(100);

    for (var i = 0; i < 50; i++) {
        if (i === 25)
            Object.defineProperty(NodeList.prototype, "length", { get() { return 10; } });

        assert_equals(arrayIndexOfNodeList(nodeList), i >= 25 ? -1 : 50);
    }
});
