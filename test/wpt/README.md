# web-platform-tests

Tests ported from [web-platform-tests](https://github.com/web-platform-tests/wpt) at commit
`23075b0cdb0eddac0af9e66eea004877ddc7d614`: `domparsing/` and `dom/`, each in the folder of the same name.

- Each WPT file becomes one `.test.ts` file that keeps the original code; `harness.ts` stands in for
  `testharness.js` and the hosting page (`document`, `body()` for the page markup).
- Known failures are listed in `expectations.json` by file and test name. They run as `todo` and do not
  fail the suite. After a fix, regenerate the entries of the affected files:

  ```bash
  node test/wpt/update-expectations.mjs test/wpt/dom/abort/*.test.ts
  ```

## Not ported

Files that need a browser (frames, windows, rendering, user input, garbage collection, cross-realm
objects) or test only HTML features are not ported. Single tests left out of a ported file carry a
`// not ported: <reason>` comment.

| File | Reason |
| --- | --- |
| dom/abort/abort-signal-any-crash.html | crash test, garbage collection |
| dom/abort/crashtests/ | crash tests |
| dom/abort/abort-signal-timeout.html | iframe |
| dom/abort/reason-constructor.html | iframe |
| dom/collections/childnodes-messagechannel-crash.html | crash test, MessageChannel |
| dom/collections/domstringmap-supported-property-names.html | HTML `dataset` |
| dom/collections/HTMLCollection-detached-root-gc.html | garbage collection |
| dom/traversal/TreeWalker-acceptNode-filter-cross-realm.html | iframe, cross-realm |
| dom/traversal/TreeWalker-acceptNode-filter-cross-realm-null-browsing-context.html | iframe, cross-realm |
| dom/traversal/TreeWalker-realm.html | iframe, cross-realm |
| dom/traversal/unfinished/ | unfinished upstream, no test harness |
| dom/ranges/crashtests/, dom/ranges/*-crash.html | crash tests |
| dom/ranges/Range-extractContents-dynamic-end.html | iframe unload |
| dom/ranges/Range-expand-shadow.tentative.html | non-standard `Range.expand()`, layout |
| dom/ranges/tentative/ | OpaqueRange: HTML form controls, layout |
| dom/events/scrolling/ | scrolling, layout, user input |
| dom/events/non-cancelable-when-passive/ (except the two synthetic-event tests) | wheel and touch input |
| dom/events/click-on-absolute-pseudo.html, focus-event-document-move.html, handler-count.html, no-focus-events-at-clicking-editable-content-in-link.html, pointer-event-document-move.html, Event-dispatch-redispatch.html, Event-dispatch-on-disabled-elements.html | user input (test_driver) |
| dom/events/element-click.html, event-disabled-dynamic.html, Event-dispatch-click.html, Event-dispatch-click.tentative.html, Event-dispatch-detached-input-and-change.html, Event-dispatch-single-activation-behavior.html, label-default-action.html, legacy-pre-activation-behavior.window.js, preventDefault-during-activation-behavior.html, EventTarget-add-listener-platform-object.html | HTML activation behavior, custom elements |
| dom/events/Event-dispatch-throwing-multiple-globals.html, event-global-extra.window.js, event-global-is-still-set-*.html, event-listener-not-fully-active-*.html, Event-timestamp-cross-realm-getter.html, EventListener-addEventListener.sub.window.js, EventListener-handleEvent-cross-realm.html, EventListener-incumbent-global-*.html | iframes, cross-realm |
| dom/events/event-global.worker.js | worker |
| dom/events/keypress-dispatch-crash.html, replace-event-listener-null-browsing-context-crash.html | crash tests |
| dom/events/Body-FrameSet-Event-Handlers.html, EventListener-invoke-legacy.html, Event-subclasses-constructors.html, Event-timestamp-high-resolution*.html, KeyEvent-initKeyEvent.html, mouse-event-retarget.html, shadow-relatedTarget.html, webkit-*.html | HTML, UI Events and CSS animation interfaces |
| dom/nodes/crashtests/, *-crash.html, remove-and-adopt-thcrash.html | crash tests |
| dom/nodes/Document-contentType/ | iframes loading files of each content type |
| dom/nodes/insertion-removing-steps/ | HTML script, iframe and form-control behavior |
| dom/nodes/moveBefore/ (except Node-moveBefore.html) | rendering, focus, CSS animations, custom elements |
| dom/nodes/attach-shadow-realm-after-adoption.html, attr-identity-preserved-across-gc.html, attr-realm-preserved-across-adoption.html, create-element-realm-after-adoption.html, node-creation-realm.html, node-realm-*.html, remove-from-shadow-host-and-adopt-into-iframe.html, MutationObserver-cross-realm-callback-report-exception.html | cross-realm |
| dom/nodes/Document-characterSet-normalization-*.html, Document-URL.html, Document-base-url-not-live.window.js, Document-cloneNode-*base-url*.window.js | document encoding and URL, set by navigation |
| dom/nodes/DOMImplementation-createDocument-no-browsing-context.html, DOMImplementation-createHTMLDocument-with-saved-implementation.html, Element-getElementsByTagName-change-document-HTMLNess.html, query-target-in-load-event.html | iframe navigation |
| dom/nodes/Node-appendChild-cereactions-vs-script.window.js, Node-cloneNode-external-stylesheet-no-bc.sub.html | custom elements, stylesheet loading |
| dom/xpath-evaluation-detached-nodes.html, dom/xpath-result-single-node-value-nullable.html | XPath, not implemented |
| dom/idlharness.any.js, dom/idlharness.window.js | idlharness.js, WebIDL parser |
| dom/slot-recalc.html, dom/svg-insert-crash.html, dom/crashtests/ | rendering, crash tests |
| dom/observable/ | Observable proposal (tentative) |
