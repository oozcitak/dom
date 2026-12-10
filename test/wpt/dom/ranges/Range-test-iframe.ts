// https://github.com/web-platform-tests/wpt/blob/master/dom/ranges/Range-test-iframe.html
// port: there are no frames here, so `RangeTestIframe` stands in for an <iframe> loading
// Range-test-iframe.html: its own HTML document and its own window scope, set up by common.js.
import { DOMImplementation } from "../../harness"
import { setupRangeTests, ownerDocument } from "../common"

// eval() in the frame's window scope; Function bodies are sloppy code, so `with` is allowed
const evalIn = new Function("scope", "src", "with (scope) { return eval(src) }")

export class RangeTestIframe {
  style: any = {}
  onload: (() => void) | null = null
  contentDocument: any = null
  contentWindow: any = null

  /** Loads the frame asynchronously, like setting an iframe's src. */
  set src(_url: string) {
    setTimeout(() => {
      const document = new DOMImplementation().createHTMLDocument("Range test iframe")
      // the page's markup: <link> and <meta> in head, the two <script>s and line breaks in body
      const [head, body] = [document.documentElement.firstChild, document.documentElement.lastChild]
      head.appendChild(document.createElement("link")).setAttribute("rel", "author")
      head.appendChild(document.createElement("meta")).setAttribute("name", "timeout")
      body.appendChild(document.createElement("script")).setAttribute("src", "../common.js")
      body.append("\n")
      body.appendChild(document.createElement("script"))
      body.append("\n")
      const window: any = { document }
      window.setupRangeTests = () => setupRangeTests(document, window)
      window.run = () => run(window)
      this.contentDocument = document
      this.contentWindow = window
      window.setupRangeTests() // common.js runs on load
      window.unexpectedException = null
      // not ported: testDiv.style.display = "none"; (CSSOM, only hides the fixture)
      this.onload?.()
    })
  }
}

// This script only exists because we want to evaluate the range endpoints
// in each iframe using that iframe's local variables set up by common.js.  It
// just creates the range and does nothing else.  The data is returned via
// window.testRange, and if an exception is thrown, it's put in
// window.unexpectedException.
function run(window: any) {
  const eval_ = (src: string) => evalIn(window, src)
  const document = window.document
  try {
    window.unexpectedException = null;

    if (typeof window.testNodeInput != "undefined") {
      window.testNode = eval_(window.testNodeInput);
    }

    var rangeEndpoints;
    // not ported: endpoints from location.hash (needs navigation)
    // Get the variable directly off the window, faster and can be done
    // synchronously
    rangeEndpoints = eval_(window.testRangeInput);

    var range;
    if (rangeEndpoints == "detached") {
      range = document.createRange();
      range.detach();
    } else {
      range = ownerDocument(rangeEndpoints[0]).createRange();
      range.setStart(rangeEndpoints[0], rangeEndpoints[1]);
      range.setEnd(rangeEndpoints[2], rangeEndpoints[3]);
    }

    window.testRange = range;
  } catch(e) {
    window.unexpectedException = e;
  }
}
