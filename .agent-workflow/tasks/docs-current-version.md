# Document only the current version

<!-- agent-workflow:start -->
**Outcome:** A reader finds one current set of docs that covers every feature on main, with no superseded formats, editions or history to sort through.
**Target:** Core and Daymark documentation, and the files that kept old documentation editions alive.
**Scope:** Specs, guides and READMEs in both repos; the follow-up, pre-operation and inventory examples; one page set in `docs/agents/`; removal of the authoring companion editions, their build script, tests and CI jobs, and Daymark's unused copies.
**Constraints:** Keep the README message, runtime behavior, packet bytes and digests, and saved-rule compatibility unchanged.
**Completion criteria:** The docs name only current formats, links resolve, the examples run on current formats, and the built SDK packet is byte-identical.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"A reader finds one current set of docs that covers every feature on main, with no superseded formats, editions or history to sort through.","scope":"Specs, guides and READMEs in both repos; the follow-up, pre-operation and inventory examples; one page set in docs/agents; removal of the authoring companion editions, their build script, tests and CI jobs, and Daymark's unused copies.","constraints":"Keep the README message, runtime behavior, packet bytes and digests, and saved-rule compatibility unchanged.","completion_criteria":"The docs name only current formats, links resolve, the examples run on current formats, and the built SDK packet is byte-identical."}
**Risk:** Contained
**Complexity:** Moderate
**Reason:** Mostly text. The code changes are example formats, file locations and removal of tooling for unreleased or superseded guide editions.
**Verification plan:** Link check over both repos; example, authoring, contract and release-script tests; byte comparison of the built SDK packet with the installed one; Daymark distribution and byte-pin tests; hosted CI.
**Approvals:** The owner asked for current-version-only documentation and a single assistant version on 2026-12-31.
**State:** Ready for review
<!-- agent-workflow:end -->

## What moved or went

- `docs/agents/` keeps four pages. The SDK packet's text and manifests moved to `authoring/instructions/` with unchanged bytes.
- Companion editions 3–9, their recipe and tests, the unused edition-2 skill, and two CI jobs pinned to one past candidate are gone. The published edition 9 stays on the Core 0.5.0 release.
- `single-effect.md` is now `scenarios.md`. `authoring-companion.md` is now `assistant-instructions.md`.

## Evidence

- All 33 packet files built from the new location match the installed SDK byte for byte.
- Authoring, contract, release-script, example and Daymark tests affected by the change pass. Two `verify-scenarios` cases need Java build output and run in hosted CI.
- `generic-simulation.test.mjs` and `generic-capacity.test.mjs` fail locally. No CI job runs them, and this change doesn't touch their inputs.
