# Milestone 4: Match text and rank checked reviews

<!-- agent-workflow:start -->
**Outcome:** Rank matching work first using editable whole-word or substring criteria. Java, Node and the paper fixture agree on the same bounded text semantics.

**Target:** Core, SDK and Daymark, starting from accepted M3.

**Scope:** Portable text functions, configured settings, checked collection sort keys from evaluator output, Daymark client-work ranking and the independent paper-matching case.

**Constraints:** Preserve existing tuples, artifacts and approvals. Retain the 256-byte String bound and existing native call and write limits. Core stays domain-independent. Private or oversize text never reaches the provider or gets truncated. Failed or unauthorized reads stay distinct from a nonmatch.

**Completion criteria:** The same compiled artifact passes shared Java and Node cases for whole-word, substring, normalization, folding, punctuation, bounds and malformed artifacts. Daymark ranks the exact requested tasks, changes terms and mode without AI or new executable bytes, and rechecks settings and approval. The paper fixture agrees with the portable matcher and multiple hits yield at most one simulated tag update.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Rank matching work first using editable whole-word or substring criteria. Java, Node and the paper fixture agree on the same bounded text semantics.","scope":"Portable text functions, configured settings, checked collection sort keys from evaluator output, Daymark client-work ranking and the independent paper-matching case.","constraints":"Preserve existing tuples, artifacts and approvals. Retain the 256-byte String bound and existing native call and write limits. Core stays domain-independent. Private or oversize text never reaches the provider or gets truncated. Failed or unauthorized reads stay distinct from a nonmatch.","completion_criteria":"The same compiled artifact passes shared Java and Node cases for whole-word, substring, normalization, folding, punctuation, bounds and malformed artifacts. Daymark ranks the exact requested tasks, changes terms and mode without AI or new executable bytes, and rechecks settings and approval. The paper fixture agrees with the portable matcher and multiple hits yield at most one simulated tag update."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:response-projection-consumer"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** A new expression profile changes executable admission and resource limits in two runtimes. Ranking now depends on checked evaluator outputs and editable configuration.

**Discovery:** The existing configured profile already binds typed params, list bounds and exact config identity. The compiler and both independent admissions already check CEL overload IDs and semantic types. The M3 collection proof obtains sort keys from host metadata, so an evaluated rank needs an explicitly declared, checked output mapping.

**Material assumptions:** Portable Unicode results require versioned data rather than platform locale rules. The new behavior can use an opt-in tuple without changing earlier producer or descriptor interpretation. If these assumptions fail, return to plan review before widening the affected contract.

**Plan:** Add `contains(text, needle)` and `matchesAny(text, terms, mode, ignoreCase)` in one opt-in checked profile. Use pinned Unicode 15.1.0 data for NFC, full default folding, categories and White_Space. Whole words are maximal runs of letters, marks, numbers or ASCII underscore, with at least one letter or number. Validate every term first. Enforce 256 UTF-8 bytes per original input, 1,024 per transform and a static aggregate allowance of 34,816 charged bytes per artifact (including handlers and skipped branches). Put exact functions and types through compiler and both admissions. Then derive a sort key from the checked result, reusing the same projection for proof and real reads. Use unavailable for oversize Daymark text unless a bounded, authorized host read with identical semantics is available. Keep settings lifecycle and the paper fixture on the shared contracts.

**Verification plan:**
- Portable meaning and exact admission → compile once and run the same Unicode, boundary, limits, forgery and retained-artifact cases in Java and Node.
- Editable ranking → run the normal Studio and Tasks path with `proposal` versus `proposals`, `renewal`, and an added `contract` term, with fixed expected order and config readback.
- Paper portability and one effect → compare the declared read with portable matching; test two hits, already present, oversize and denied/expired cases without native writes.

**Plan review:** Agent technical review: the architect recommended the exact opt-in tuple, bounded Unicode semantics and checked result-to-sort-key binding before implementation.

**Approvals:** Not required at this risk level.

**State:** Blocked
<!-- agent-workflow:end -->

The M4 contract is ready. Start implementation after M3 acceptance. Candidate tuple: `keir/5`, `keir-dcm/6`, `keir-artifact/6`, `keir-scenario/6`, producer `0.8.0`, descriptor recipe `/3`. Use the established [implementation brief](../../docs/internal/user-defined-workflows.md#4-match-text-predictably).

The canonical [Unicode 15.1.0 UCD archive](https://www.unicode.org/Public/zipped/15.1.0/UCD.zip) was downloaded and checked as `sha256:cb1c663d053926500cd501229736045752713a066bd75802098598b7a7056177`. Generate the shared table from `UnicodeData.txt`, `DerivedNormalizationProps.txt`, `CaseFolding.txt` and `PropList.txt`; use `NormalizationTest.txt` to verify NFC. Include the Unicode data license with distributed copies.

M3 was accepted on Daymark `80c770d`. M4 implementation started on `work/m4-bounded-review-text`, pinned to the accepted M3 Core stack at `f652cc3`, which includes the current Core `main` baseline. Two generations of the shared Unicode table from the pinned archive were byte-identical: 2,061 canonical decompositions, 941 composition pairs and 1,530 default full case-fold mappings. Both runtimes package the table and its license.

The compiler emits the exact `/6` artifact in `conformance/keir-6/`. Java and Node passed its 16 shared cases, rejected a forged overload and a charge above 34,816, and independently accepted the exact charge ceiling. Each passed all 19,074 Unicode normalization rows (95,370 assertions). The compiler test counts a skipped branch and preserves configured artifacts from the older tuple. The full `runtime-node` suite passed 544 cases with no skips; compiler and runtime JVM suites reported no failures, errors or skips. The SDK packet, checked rank mapping, editable Daymark view and paper fixture still require verification.

The independent runtime review found no blockers in the Core profile. The architect follow-up tightened mode to an enum with exactly two declared values and specified the existing isolation and manifest pins for `outputFields`. The SDK compares mapped Integer values using exact int64 ordering and rejects metadata overrides. Focused checks passed for the new packet, retained packet bytes, checked ordering, and a wrong or missing rank. The packaged paper fixture and retained task/configured checks passed locally before the final admission and SDK changes. Fresh package verification and the normal Daymark Studio and Tasks journey are still pending.

Core candidate `6572ff8` includes the exact `/6` compiler/runtime and edition 12. The focused Java cases and 555 Node and SDK checks passed with zero skips. Fresh installed-package tests passed for paper text, both planned-task cases and configured evidence. Daymark's scripted Studio-to-Tasks case passed the order contrast below, rejected an incorrect expected rank and invalid whole-word terms, applied both edits without another provider call, preserved executable bytes and restored the original approval. A title over the UTF-8 limit counted as failed and prevented authoritative detail access. The retained M3 collection case and the focused native/package tests passed. Browser compatibility, independent result review and hosted/live acceptance remain open.

## Frozen M4 live acceptance

Use a fresh isolated Personal Task view named **Client work first**. Keep prior Weekly, High priority and grouped completion revisions and selections intact. Seed open tasks in the same project with the titles below, plus one completed task with a matching title. Keep the editable criteria in the Personal view settings.

> Show my open tasks in one section. Put titles containing the whole word renewal or proposal first, ignoring capitalization. Within the matches and within the other tasks, sort by title. Hide completed tasks. Let me edit the search terms and switch between whole words and substrings later.

| View | Exact open-task order |
| --- | --- |
| Original whole words | Send proposal; Write renewal; Buy supplies; Review proposals; Sign contract |
| Add `contract` | Send proposal; Sign contract; Write renewal; Buy supplies; Review proposals |
| Switch to substrings | Review proposals; Send proposal; Sign contract; Write renewal; Buy supplies |

Only Claude operates the live configured provider. One correction is available for the Send. Check independent examples and exact Tasks output before and after reload, then apply the two settings edits without AI. Compare original and edited executable bytes and approval pins. After the first edit, restore the original revision and verify the first order, restore the checked contract revision, then switch to substrings and reload. The screen restores the previous approval; the API test also restores the original after both edits. Retain actual usage and score behavior, promise, proof and clarity separately. An oversize UTF-8 title on a disposable copy must show the view as incomplete; do not use it to invalidate the normal walkthrough dataset.

The exact candidate [`6f4b0d0`](https://github.com/rore/keir-demo-app/commit/6f4b0d0ccab87a04c0b0a03f025627fd9f2a01d2) passed [hosted attempt 52864529154/1](https://github.com/rore/keir-demo-app/actions/runs/52864529154/attempts/1): **9m11s** from queue through completion, **23m34s** summed job time, 971 Node passes and 12 skips, 102 and 317 Chromium passes, all three required JVM cases passed. An earlier attempt caught a stale compiler-digest assertion; this candidate verifies the installed compiler against committed package provenance. Both frozen archives passed clean offline install, build and provenance checks. The 443 forward and 438 recovery files match manifest SHA-256 `2a04630727375a47769290f1e90089769866947005e5a66d2b30b843305af3e3`. A copied schema-27 store preserved three exact Live results and all 38 application tables through recovery → candidate → recovery. Fourteen fresh installed fixture checks passed, including both SDK entry paths, plus the configured SDK smoke. The independent offline/screen and single live result are pending.

Claude's offline review of `6f4b0d0` passed behavior and held promise, proof presentation and clarity (W62–W66). No live Send was made. Corrections explain the ranked order and resolved settings in user language, label checked examples by title, prefill previous expectations without accepting unchecked answers, explain hidden live terms to the provider, and make whole-word fields clearer. W67 changes the walkthrough order above, preserving previous-version Restore.

Successor [`98e0b67`](https://github.com/rore/keir-demo-app/commit/98e0b6791932b2cdcee5e90d03e4f23558e2ce74) passed [hosted attempt 52868445960/1](https://github.com/rore/keir-demo-app/actions/runs/52868445960/attempts/1) in **8m18s** inclusive, **20m03s** summed. Node 971 passed/12 skipped; Chromium 102 and 317; all three required JVM cases passed. Exact archives match manifest `a87928f358630c4b41882d4bc2013f367d4f23b16ef3048a44e37197f06fc4b4`; clean build and recovery retained three Live results and all 38 tables. Claude passed all four offline grades at all three required sizes and verified Save for later and Compare. W68 (name the task in a refused example) and W69 (avoid “matching” for the view's overall count) are nonblocking deferrals. The exact live run was cleared; result pending.

**Live HOLD (W70).** One Send and one provider call with zero corrections; 12,277 input tokens and 3,765 output tokens, **$0.075871 estimated**, actual bill unknown. The returned proposal never reached examples and nothing was saved. Behavior, proof and clarity failed; the no-save promise was accurate. The live wire described example facts as a string but accepted only JSON text. The captured proposal passes offline when its facts are encoded as JSON; its independently expected Live order is unchanged. Replace the two-shape union with a closed object with optional `clientRank` (nullable on the provider wire). Keep exact rank admission for `/6` and retained no-rank facts for `/5`. Recheck both proposals and the actual tool schema before another live Send. No uncertain Send or write to replay.

The focused fix is Daymark [`21aadf3`](https://github.com/rore/keir-demo-app/commit/21aadf35c07660a9fcd97409ea7acd7f63c8d119), incorporated in the [combined qualification candidate](https://github.com/rore/keir-demo-app/commit/4194f23b8056ad23ca427f705344ab7c63356ad5). The scripted provider verified the exact tool schema, a ranked object response and a retained collection object with `clientRank: null`. Both complete Node journeys passed. The compiler, runtime, packet bytes and M4 web assets did not change from the same combined build before this fix. Captured-reply and exact hosted results pending.

The hosted successor is [`022775d`](https://github.com/rore/keir-demo-app/commit/022775db7eeeea9b99e5ac9d5a41cfe0ace0d0e2) ([attempt 1](https://github.com/rore/keir-demo-app/actions/runs/52872021462/attempts/1)). It carries the same W70 fix and corrects M6 integration regressions. Before another live Send, require the full hosted result and Claude's captured-reply recheck of the exact wire. Then use fresh private data and the unchanged frozen prompt and Restore sequence.

Claude cleared W70 offline on `022775d`: the provider's tool schema exposes a closed facts object with nullable rank. The captured M4 response and the retained M3-A response both checked successfully without a provider call. [Hosted attempt 52872021462/1](https://github.com/rore/keir-demo-app/actions/runs/52872021462/attempts/1) passed in **7m14s** inclusive, **18m42s** summed: Node 978 passed/12 skipped, Chromium 106 and 317, all three mandatory JVM cases passed. Claude was cleared for one frozen Send on this exact archive. The live result remains open.

**Live HOLD (W75).** The second frozen Send on `022775d` confirmed W70 fixed. The provider gave a matching completed example rank `"0"` because the example `facts` description conflicted with the host semantics. Host validation rejected it and nothing was saved. One Send and call, zero corrections: 12,277 input, 3,555 output, **$0.073351** estimated, billed cost unknown. M4 total: two Sends and calls, 24,554 input, 7,320 output, **$0.149222** estimated. Offline, changing only the expected value failed as it should; correcting both the return and expectation for the hidden match produced the exact frozen order. Align the example description with the published host semantics: rank `"0"` only for a visible text match and `"1"` for all hidden tasks. Keep the exact hidden-result checks and the same prompt.

W75 grades: behavior, proof and clarity failed. The no-save promise passed. The existing ranked fixture includes a completed title that matches. Its provider-facing assertion now checks the actual example description, and the full settings journey passed on that contract. The successor still needs independent replay against the captured proposals. A frozen fresh Send is the only check that establishes live behavior; do not repeat it on the failed build.

Carry forward these collection follow-ups: W54 correction cannot change a missing collection witness; W55 redundant-key phrasing is mitigated, while the per-key proof stays strict. W59 misdescribes a failed exclusion guard as failed examples. Missing settings plus an unwired rule cannot fit the one-change correction. W61 mixed-case order wording, epoch dates in examples and awkward summaries remain presentation follow-ups. Preserve the accepted M3 behavior and evidence rather than widening the correction boundary.

The combined successor [`bfb691c`](https://github.com/rore/keir-demo-app/commit/bfb691ca752d8d5983c9c4b93d371af8f146cde7) contains the W75 wording fix and the preserved hidden-match fixture. [Hosted attempt 52874802247/1](https://github.com/rore/keir-demo-app/actions/runs/52874802247/attempts/1) and Claude's offline captured-reply rechecks are pending. No Send is cleared on this SHA yet.
