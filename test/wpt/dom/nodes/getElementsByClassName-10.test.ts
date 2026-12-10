// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassName-10.xml
import { test, assert_array_equals, xmlPage } from "../../harness"

const document = xmlPage(`<html xmlns="http://www.w3.org/1999/xhtml" xmlns:g="http://www.w3.org/2000/svg">
 <head>
  <title>document.getElementsByClassName(): compound</title>
  <script src="/resources/testharness.js"></script>
  <script src="/resources/testharnessreport.js"></script>
 </head>
 <body>
  <div id="log"/>
  <div id="tests">
    <x class="a"/>
    <g:x class="a"/>
  </div>
  <script></script>
 </body>
</html>`, "application/xml")

test(function() {
                 assert_array_equals(document.getElementsByClassName("a"),
                                     document.getElementById("tests").children);
               })
  
