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

**State:** Ready to implement
<!-- agent-workflow:end -->

The M4 contract is ready. Start implementation after M3 acceptance. Candidate tuple: `keir/5`, `keir-dcm/6`, `keir-artifact/6`, `keir-scenario/6`, producer `0.8.0`, descriptor recipe `/3`. Use the established [implementation brief](../../docs/internal/user-defined-workflows.md#4-match-text-predictably).

The canonical [Unicode 15.1.0 UCD archive](https://www.unicode.org/Public/zipped/15.1.0/UCD.zip) was downloaded and checked as `sha256:cb1c663d053926500cd501229736045752713a066bd75802098598b7a7056177`. Generate the shared table from `UnicodeData.txt`, `DerivedNormalizationProps.txt`, `CaseFolding.txt` and `PropList.txt`; use `NormalizationTest.txt` to verify NFC. Include the Unicode data license with distributed copies.

M3 was accepted on Daymark `80c770d`. M4 implementation started on `work/m4-bounded-review-text`, pinned to the accepted M3 Core stack at `f652cc3`, which includes the current Core `main` baseline. Two generations of the shared Unicode table from the pinned archive were byte-identical: 2,061 canonical decompositions, 941 composition pairs and 1,530 default full case-fold mappings. Both runtimes package the table and its license.

The compiler emits the exact `/6` artifact in `conformance/keir-6/`. Java and Node passed its 16 shared cases, rejected a forged overload and a charge above 34,816, and independently accepted the exact charge ceiling. Each passed all 19,074 Unicode normalization rows (95,370 assertions). The compiler test counts a skipped branch and preserves configured artifacts from the older tuple. The full `runtime-node` suite passed 544 cases with no skips; compiler and runtime JVM suites reported no failures, errors or skips. The SDK packet, checked rank mapping, editable Daymark view and paper fixture still require verification.

The independent runtime review found no blockers in the Core profile. The architect follow-up tightened mode to an enum with exactly two declared values and specified the existing isolation and manifest pins for `outputFields`. The SDK compares mapped Integer values using exact int64 ordering and rejects metadata overrides. Focused checks passed for the new packet, retained packet bytes, checked ordering, and a wrong or missing rank. The packaged paper fixture and retained task/configured checks passed locally before the final admission and SDK changes. Fresh package verification and the normal Daymark Studio and Tasks journey are still pending.
