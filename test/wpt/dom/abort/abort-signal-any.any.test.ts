// https://github.com/web-platform-tests/wpt/blob/master/dom/abort/abort-signal-any.any.js
import { AbortController, AbortSignal } from "../../harness"
import { abortSignalAnySignalOnlyTests, abortSignalAnyTests } from "./resources/abort-signal-any-tests"

// META: script=./resources/abort-signal-any-tests.js

abortSignalAnySignalOnlyTests(AbortSignal);
abortSignalAnyTests(AbortSignal, AbortController);
