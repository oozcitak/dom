// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-31.htm
import { async_test, assert_equals, document, head, body, frameSource } from "../../harness"
// port: the page the iframe loads, getElementsByClassNameFrame.htm
frameSource("getElementsByClassNameFrame.htm", `<html class="foo"><head class="foo"><meta charset="utf-8"/><title>getElementsByClassName</title></head><body class="foo"></body></html>`)

head(`<meta charset="utf-8"/><title>getElementsByClassName across documents</title><link rel="help" href="https://dom.spec.whatwg.org/#dom-document-getelementsbyclassname"/><script src="/resources/testharness.js"></script><script src="/resources/testharnessreport.js"></script>`)
document.documentElement.setAttribute("class", "foo")
body(`<div id="log"></div>
<script class="foo"></script>`)

async_test(function() {
  var iframe = document.createElement("iframe");
  iframe.onload = this.step_func_done(function() {
    var collection = iframe.contentDocument.getElementsByClassName("foo");
    assert_equals(collection.length, 3);
    assert_equals(collection[0].localName, "html");
    assert_equals(collection[1].localName, "head");
    assert_equals(collection[2].localName, "body");
  });
  iframe.src = "getElementsByClassNameFrame.htm";
  document.body.appendChild(iframe);
});
