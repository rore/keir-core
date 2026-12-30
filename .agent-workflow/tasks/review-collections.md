# Milestone 3: Group, order and limit saved reviews

<!-- agent-workflow:start -->
**Outcome:** Show the next open tasks in priority and due-date order, and the latest ten completions per project.

**Target:** Core and Authoring SDK at `1092c49b441f68877cf6bb2e558e2c08d208ed3b` plus the accepted SDK source delta; Daymark integration based on accepted M2 `6eb797184b8897fb5fac7af5fb5a03f9921d3a3e`.

**Scope:** Opt-in reviewed collection definitions, shared reference evaluation and comparison, Daymark Tasks and Studio, and the independent planned-date and archive fixture.

**Constraints:** Keep prior definitions, approvals and sorting intact. The host owns authorization, native facts, snapshots and limits. Neither sorting nor grouping enters the evaluator's program input.

**Completion criteria:** Open tasks sort High, Normal, Low, actual due time ascending with undated last, and stable ties. Completion groups with 12 and 3 matches display 10 and 3 with correct cutoff, counts and order. Incomplete results cannot claim a definitive top ten. Comparison explains cutoff changes without attributing false reorders. The independent fixture proves planned-date order and authorized archives through the same SDK API.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Show the next open tasks in priority and due-date order, and the latest ten completions per project.","scope":"Opt-in reviewed collection definitions, shared reference evaluation and comparison, Daymark Tasks and Studio, and the independent planned-date and archive fixture.","constraints":"Keep prior definitions, approvals and sorting intact. The host owns authorization, native facts, snapshots and limits. Neither sorting nor grouping enters the evaluator's program input.","completion_criteria":"Open tasks sort High, Normal, Low, actual due time ascending with undated last, and stable ties. Completion groups with 12 and 3 matches display 10 and 3 with correct cutoff, counts and order. Incomplete results cannot claim a definitive top ten. Comparison explains cutoff changes without attributing false reorders. The independent fixture proves planned-date order and authorized archives through the same SDK API."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:response-projection-consumer"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Collection limits change user-visible results and evidence semantics. Work spans SDK, native readers, Studio and a second host. Intended code paths are unclassified by Redline.

**Discovery:** `authoring/evaluation-packet.mjs` admits the fixed section form. `authoring-sdk/mini-app-preparation.mjs` checks it against modeled fields and independent examples. `authoring-sdk/review-comparison.mjs` compares exact section, reason and sort key but cannot represent cutoff or distinguish relative order from a change to a key. Daymark `src/personal-review.mjs` owns its existing per-record evaluator and separate traversal for reads and comparisons. `src/app.mjs` and `src/shared-completion-authoring.mjs` also use that reader in active detail and settings preview.

**Material assumptions:** A collection view is a reviewed host projection over existing read-only evaluation, not a new Keir expression or artifact format. Host-supplied metadata can be read and revalidated on the same authorized snapshot. If either assumption fails, stop and resolve the affected contract before widening the change.

**Plan:** Follow milestone 3 in `docs/internal/user-defined-workflows.md`. Start with a domain-independent SDK projection. Admit an opt-in, closed `view.collection` in a new pinned preparation edition. Keep the old three-field view and its readers. The collection uses fixed section order or one checked section and a declared grouping field, up to three distinct declared typed sort fields, pinned collation and absolute missing placement, ascending stable ID ties and an optional bounded limit. Authorize before deduplication; evaluate all bounded candidates before sorting and limiting, then paginate. Expose matched, displayed and cutoff facts and definitive versus partial completeness. Compare displayed sets on one snapshot, with relative order only for same-group survivors. Bind the definition and effective field semantics to the existing revision witness; independently check order, counts and cutoff before approval or Apply. Daymark supplies project, priority rank and actual timestamps outside evaluation inputs. Use the shared projection on list, detail, preview and comparison; an individually evaluated task cannot establish membership in a limited view. The archive/planned-date fixture assignment is unconfirmed.

**Verification plan:** Test shuffled pages, equal keys, undated rows, duplicate IDs and group labels, a late winner, an unauthorized newer row, interruption and failures. Compare case 11 entering at 10 and its displacement without relative-position noise. Retain the M2 read, compare, no-write and exact-witness controls. Exercise the installed SDK through the normal Daymark view and the independent task fixture; run desktop and phone checks.

**Plan review:** Agent technical review: Architect GO for the collection contract against Core `1092c49` and Daymark `a2c3629`. Requires the pinned opt-in descriptor, exact evidence on declared order and cutoff, full read scope for limited detail, and relative order of same-group survivors. Confirmed that fixture ownership remains open.

**Approvals:** Not required at this risk level.

**State:** Ready to implement
<!-- agent-workflow:end -->

## Implementation

Isolated source checkout starts at the exact M2 package source. Implement the bounded reference projection first. The compiler, runtimes, existing view bytes and live store are outside this slice.

The SDK projection and comparison have six passing focused checks: priority/date sorting with undated last, stable ties, two same-label groups, 12/3 matches limited to 10/3, partial results, cutoff displacement and direction reversal. The shared traversal rechecks access, evaluates identical IDs once and rejects conflicting copies. A synthetic Super Productivity-shaped host fixture passes planned-day sorting with inverted due dates, authorized archive inclusion, duplicates, missing planned days and a late winner. It checks the SDK reference API; installed-package and real evaluation qualification remain open. Daymark separately passed 21 focused checks with an opt-in snapshot that reads exact due/completion times while the legacy snapshots stay byte-equivalent. The new preparation packet, independent collection witnesses and end-to-end Daymark integration remain open.

M3 resumed after the combined Studio/M2 GO and hosted pass on Daymark `1559b5bb87c4ff41609beaad5bcc089bc4ecee7c`. The Daymark worktree moved to that exact base with its four M3 changes preserved. The Core worktree incorporated the accepted SDK source delta (`a3ad29b933494cc09957d518047a2f9ddb28fb1c`), including the nested-evidence changes, while retaining the collection export. Five focused Core checks passed. The synthetic planned-date/archive fixture then passed against an installed local package using the public collection export. The same isolated package passed both Daymark metadata tests: actual dates reach the projection without expanding evaluator inputs, and the legacy snapshot still matches. This qualifies the packaged reference API; it does not qualify the real fixture evaluator or complete the authoring format. Next implementation slice: pinned collection descriptor and independently fixed order, membership and cutoff witnesses.

Final M2 acceptance is on Daymark `6eb7971`. Core's isolated M3 checkout now includes the accepted SDK correction-explanation delta (`ef596d2269d298b53e949b9ce01700bf87fa8ed8`) with both the package pin and collection export preserved. All five focused collection and synthetic fixture checks passed. The isolated Daymark checkout was advanced to `6eb7971`; its four parked paths match the previously composed tree `fb1c1ae10b0f00d1663f64fd890edca9c08b09c3`. Both Daymark metadata checks and all 11 shared authoring regressions passed in isolated copies using the combined SDK sources and accepted M2 distribution files. The real installed task fixture, pinned witnesses and native collection integration are still open.

The independent planned-task fixture now runs from `examples/authoring/planned-tasks-collection.test.mjs` against the installed SDK, compiler and Node runtime. Two compiled read-only rules drive open and completed views. The fixture verifies inverted due dates, authorized archive inclusion, exact 12/3 → 10/3 results, page-order independence, rejected duplicate conflicts, and inconclusive partial scans. The wrong compiled rule fails the independent witness. This is a portable fixture, not a Super Productivity installation.

The opt-in edition 10 packet admits collection fields only for a declared evaluation entrypoint and parses independent membership, order and cutoff expectations. Edition 9 retains the old view and case wire. Six focused packet/projection checks passed, and an isolated installed archive loaded both pinned editions and passed the real compiled fixture. Collection proof is not yet connected to preparation, saved evidence or Daymark’s normal entry points. Keep those paths closed until witness execution and readback are wired.

The installed SDK now checks collection witnesses before offer, during native checks and on saved readback. The independent fixture rejects the wrong order before saving and reads the accepted selection back as Live from a reopened SDK. Daymark’s scripted Studio journey checks the exact 12/3 → 10/3 projection, applies the checked revision, rejects detail reads for hidden and below-cutoff tasks, and admits a late winner while rejecting the displaced row. The same run saves changed settings with identical artifact bytes and compares Live with Draft. A deadline failure on the settings-save check exposed repeated full proof reads inside the per-case deadline. Full proof is now revalidated at the boundaries and fresh authority is checked for every synthetic invocation; the one-second runtime deadline is unchanged. Screen, clean package and combined review evidence still need to be recorded.
