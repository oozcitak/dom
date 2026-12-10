// https://github.com/web-platform-tests/wpt/blob/master/dom/nodes/getElementsByClassNameFrame.htm
import { document, head } from "../../harness"

head(`<meta charset="utf-8"/><title>getElementsByClassName</title>`)
document.documentElement.setAttribute("class", "foo")
document.body.setAttribute("class", "foo")

