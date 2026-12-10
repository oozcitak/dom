# web-platform-tests

Tests ported from [web-platform-tests](https://github.com/web-platform-tests/wpt) at commit
`23075b0cdb0eddac0af9e66eea004877ddc7d614`: `domparsing/` (top level of this folder) and `dom/` (in `dom/`).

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
