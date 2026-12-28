# Ground the first authoring response in the host's capabilities

<!-- agent-workflow:start -->
**Outcome:** The assistant answers a request according to the behavior the person wants and the capabilities the current application actually declares.

**Target:** Authoring SDK and Daymark. Acceptance also uses the existing inventory host.

**Scope:** Shared authoring instructions and tool wording, scoped host declarations, review wording, and independent first-response checks.

**Constraints:** Preserve pinned packet bytes, saved approvals, host authorization, the save deadline, and the one-correction allowance. Review and example evidence do not prove the assistant understood the request.

**Completion criteria:** Both SDK paths use the same decision rule. Independent checks cover a supported request, an unresolved business choice, a known limit, an unknown guarantee, and a revision that preserves unaffected behavior. A narrower proposal requires explicit agreement. Review distinguishes the assistant's interpretation, the program's behavior, and the examples that passed.

**Requirement baseline:**
{"source":"roadmap/features/checked-authoring-review.md#follow-up","outcome":"The assistant answers a request according to the behavior the person wants and the capabilities the current application actually declares.","scope":"Shared authoring instructions and tool wording, scoped host declarations, review wording, and independent first-response checks.","constraints":"Preserve pinned packet bytes, saved approvals, host authorization, the save deadline, and the one-correction allowance. Review and example evidence do not prove the assistant understood the request.","completion_criteria":"Both SDK paths use the same decision rule. Independent checks cover a supported request, an unresolved business choice, a known limit, an unknown guarantee, and a revision that preserves unaffected behavior. A narrower proposal requires explicit agreement. Review distinguishes the assistant's interpretation, the program's behavior, and the examples that passed."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Changes provider-visible behavior and the wording a person relies on before approval. No changes to runtime authority, approval guards, storage or spending.

**Discovery:** Daymark asked for IDs for new sections and treated grouping by date presence as an answer to sorting by actual due date. The shared guide limits isolation facts to examples, but Daymark put runtime limits there. The versioned guide and clarification tool do not agree on when to ask. The SDK can verify a program and examples that share the same misreading; an SDK Studio heading calls the assistant's interpretation “Agreed behavior.”

**Material assumptions:** The existing authorized catalog and semantics can declare the facts needed for the qualified requests. If a fact is absent, report what cannot be established. Add no host field, operation or access unless the host explicitly supports it. Keep the current package and all retained pin readers working.

**Plan:** Replace conflicting authoring guidance with one versioned decision rule shared by the SDK convenience API and separate components. Determine the intended result and material constraints before choosing implementation. If the host supports it, prepare it using declared defaults and new internal names; reuse carried-forward IDs. If an essential business choice remains open, ask only about that choice. If any essential part is unavailable or unknown, distinguish those cases and stop before proposing a substitute. Resolve existing host-owned references through the host. Describe runtime facts in host semantics, with fixtures confined to example inputs and observations. Show the interpretation alongside the derived behavior and independent checks. Keep Milestone 1's evaluation-check fixes in its existing record and use one compatibility plan for any shared packet change.

**Verification plan:** Test both SDK request paths against exact packaged inputs and verify earlier packet and revision readback. Reproduce the program-and-examples misreading offline and verify honest review labels. Independently fix expected outcomes before real authoring: a Daymark view, a write rule, the same inventory request with and without its host relationship, a mixed request followed by explicit acceptance of an alternative, and a revision preserving untouched constraints. Grade the first response separately from recovery. Verify authorized provider-visible facts against the native host behavior and a counterexample. Reuse the authorized Daymark live gate; no new paid sweep.

**Plan review:** Agent technical review: accepted the plan on `0aa85e3` and Daymark `0154837`. Keep common conversation guidance independently pinned. Use a distinct checker pin for new evaluations and preserve editions 3 and 4; edition 5 remains reserved for settings. Mark a filtered catalog partial on both authoring paths and keep the original snapshot identity. Test older selections, stale offers, mixed catalogs and configured checks. Live stays paused until the combined result is qualified.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

The [saved-review record](saved-personal-review.md#local-demo-and-live-acceptance) owns the live Daymark gate and the three evaluation regressions. This record owns the decision rule and capability descriptions shared across hosts.

## Implementation

Both SDK paths use the same verified conversation guide and report filtered catalogs as partial without changing the original snapshot. Daymark puts its actual date and ordering limits in host semantics. Resolved project references stay scoped to the current request, and example facts describe only the example. Studio labels the assistant's interpretation separately from program-derived behavior and checked examples.

New unconfigured evaluations use edition 6. A comparison of one required enum field can eliminate only the impossible precedence witness. Other comparisons keep both checks. The one repair names the needed combination and appends an example without altering existing expectations. A constant evaluation uses one Boolean step. Existing edition-4 selections keep their original proof; an old unsaved offer cannot authorize a new confirmation. Edition 5 remains reserved for configured authoring and will incorporate the same correction before integration.

The installed SDK evaluation smoke passed both enum polarities, unchanged exact results, an appended overlap repair, constant evaluation and preservation of an older Live selection while rejecting its stale offer. The retained smoke passed with SDK 0.1.1 readback. All ten retained packet files and both compiler JARs match byte-for-byte.

[Daymark `2ca469a`](https://github.com/rore/keir-demo-app/commit/2ca469a9d67a0ff0f23b1d4ded07da7dfbd4be2f) passed a clean install, installed archive verification, the build, 43 focused Node checks and 12 browser checks. The inventory fixture was skipped because its Java assets were not staged. Independent combined review and live qualification remain open.

The independent result review reproduced an incomplete repair hint when a named section choice was returned only for open records. The checker correctly rejected the hidden witness. The correction in `0b0011a` carries the conditions for reaching named choices into the hint, keeping alternative uses separate. The installed smoke passed the one append-only repair and the previous Live readback. Independent review cleared the delta. [Daymark `e36d61f`](https://github.com/rore/keir-demo-app/commit/e36d61fd0cd216f007d95bc047a8ac509141b129) passed the archive checks and two-account browser run and is now serving the usual demo. A verified backup is available and all 37 tables retained their rows. The bounded independent live sequence is pending.
