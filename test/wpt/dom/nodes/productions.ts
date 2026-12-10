// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/productions.js
import {  } from "../../harness"

export var invalid_names = [""] // XXX
export var valid_names = ["x", "X", ":", "a:0", "invalid^Name", "\\", "'", '"', "0", "0:a", ":a", "x:y:x", "~"]
export var invalid_qnames = ["b:"] // XXX
