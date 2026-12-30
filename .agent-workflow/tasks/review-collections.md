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

**Verification plan:**
- Exact order and cutoff → run shuffled pages, equal keys, undated rows, duplicate IDs and labels, a late winner and an unauthorized newer row.
- Completeness and comparison → interrupt or fail an invocation; compare case 11 entering at 10 and the displaced row without relative-position noise.
- Compatibility and portability → retain M2 read, compare, no-write and exact-witness controls; run the installed SDK through the normal Daymark view and independent task fixture.
- Normal Studio and Tasks journey → verify desktop and phone screens, native detail, no-write preview, save, approval, reload and exact restore.

**Plan review:** Agent technical review: Architect GO for the collection contract against Core `1092c49` and Daymark `a2c3629`. Requires the pinned opt-in descriptor, exact evidence on declared order and cutoff, full read scope for limited detail, and relative order of same-group survivors. Confirmed that fixture ownership remains open.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Isolated source checkout starts at the exact M2 package source. Implement the bounded reference projection first. The compiler, runtimes, existing view bytes and live store are outside this slice.

The SDK projection and comparison have six passing focused checks: priority/date sorting with undated last, stable ties, two same-label groups, 12/3 matches limited to 10/3, partial results, cutoff displacement and direction reversal. The shared traversal rechecks access, evaluates identical IDs once and rejects conflicting copies. A synthetic Super Productivity-shaped host fixture passes planned-day sorting with inverted due dates, authorized archive inclusion, duplicates, missing planned days and a late winner. It checks the SDK reference API; installed-package and real evaluation qualification remain open. Daymark separately passed 21 focused checks with an opt-in snapshot that reads exact due/completion times while the legacy snapshots stay byte-equivalent. The new preparation packet, independent collection witnesses and end-to-end Daymark integration remain open.

M3 resumed after the combined Studio/M2 GO and hosted pass on Daymark `1559b5bb87c4ff41609beaad5bcc089bc4ecee7c`. The Daymark worktree moved to that exact base with its four M3 changes preserved. The Core worktree incorporated the accepted SDK source delta (`a3ad29b933494cc09957d518047a2f9ddb28fb1c`), including the nested-evidence changes, while retaining the collection export. Five focused Core checks passed. The synthetic planned-date/archive fixture then passed against an installed local package using the public collection export. The same isolated package passed both Daymark metadata tests: actual dates reach the projection without expanding evaluator inputs, and the legacy snapshot still matches. This qualifies the packaged reference API; it does not qualify the real fixture evaluator or complete the authoring format. Next implementation slice: pinned collection descriptor and independently fixed order, membership and cutoff witnesses.

Final M2 acceptance is on Daymark `6eb7971`. Core's isolated M3 checkout now includes the accepted SDK correction-explanation delta (`ef596d2269d298b53e949b9ce01700bf87fa8ed8`) with both the package pin and collection export preserved. All five focused collection and synthetic fixture checks passed. The isolated Daymark checkout was advanced to `6eb7971`; its four parked paths match the previously composed tree `fb1c1ae10b0f00d1663f64fd890edca9c08b09c3`. Both Daymark metadata checks and all 11 shared authoring regressions passed in isolated copies using the combined SDK sources and accepted M2 distribution files. The real installed task fixture, pinned witnesses and native collection integration are still open.

The independent planned-task fixture now runs from `examples/authoring/planned-tasks-collection.test.mjs` against the installed SDK, compiler and Node runtime. Two compiled read-only rules drive open and completed views. The fixture verifies inverted due dates, authorized archive inclusion, exact 12/3 → 10/3 results, page-order independence, rejected duplicate conflicts, and inconclusive partial scans. The wrong compiled rule fails the independent witness. This is a portable fixture, not a Super Productivity installation.

The opt-in edition 10 packet admits collection fields only for a declared evaluation entrypoint and parses independent membership, order and cutoff expectations. Edition 9 retains the old view and case wire. Six focused packet/projection checks passed, and an isolated installed archive loaded both pinned editions and passed the real compiled fixture. Collection proof is not yet connected to preparation, saved evidence or Daymark’s normal entry points. Keep those paths closed until witness execution and readback are wired.

The installed SDK now checks collection witnesses before offer, during native checks and on saved readback. The independent fixture rejects the wrong order before saving and reads the accepted selection back as Live from a reopened SDK. Daymark’s scripted Studio journey checks the exact 12/3 → 10/3 projection, applies the checked revision, rejects detail reads for hidden and below-cutoff tasks, and admits a late winner while rejecting the displaced row. The same run saves changed settings with identical artifact bytes and compares Live with Draft. A deadline failure on the settings-save check exposed repeated full proof reads inside the per-case deadline. Full proof is now revalidated at the boundaries and fresh authority is checked for every synthetic invocation; the one-second runtime deadline is unchanged. Screen, clean package and combined review evidence still need to be recorded.

Independent review found that `createAuthoring()` could approve a contradictory stored reason on a below-cutoff row and that component preflight could overlook drift in collection declarations before dispatch. The SDK now rechecks exact expected rows as well as the aggregate witness during approval and binds the collection declaration in rediscovery. Focused regressions passed for both failures. The Daymark test also passed for High → Normal → Low with actual due dates, undated last and stable ties, and for latest completions with ties resolved by title. The earlier packaged SDK passed all 11 retained shared-loop regressions. An offline Chromium run displayed the exact collection at 1280×720, 390×664 and 844×390, opened the late winner in the native editor and returned focus on close.

## Result review

Agent technical review: The architect cleared both SDK findings and verified the installed archive `sha256:2d39b2183dab8903467fb0aef3651d9737987a6b85a7d7fb7acaf65338f612d2`. The earlier combined review found no other blocker in full-scope detail, comparison, settings fences or the retained ordinary pin.

Reviewed revision: Core `42a34c3abe729c3fa3711f75b058648ca5c5f9bc`; Daymark collection integration on `6eb7971` as described above.

Verification adequacy: The installed fixture rejected the wrong order and a contradictory below-cutoff reason, then approved, activated and reopened the intact evidence. Tightening or removing the declaration blocked rediscovery before dispatch. Nine Daymark distribution checks passed on the corrected archive, including all retained package pins. This covers the two review findings; hosted and live qualification are separate.

The Daymark qualification snapshot is `a343e263034c32a903e1a9a108ec532d29941db4` on accepted M2. It bundles the corrected SDK and retains the M2 runtime, compiler and packet bytes. Its last test-only commit verified that the saved view admits a new authorized project and excludes a newer foreign completion.

Both retained Personal Chromium journeys passed on the qualification source, covering separate saved views, normal task detail, lost replies, settings, and the unsupported planned start date. The exact forward and recovery archives both installed and built offline. A copy of retained data passed a recovery → candidate → recovery round trip: all three Live result sets and all 23 saved table snapshots stayed equal. The configured compiler and Java runtime each passed two source conformance checks; the installed Node runtime passed two matching cases and the installed configured authoring smoke passed. No package publication. [Hosted run 52822438848](https://github.com/rore/keir-demo-app/actions/runs/52822438848) and the independent offline screen review are in progress.

[Core contract CI](https://github.com/rore/keir-core/actions/runs/52823568810/attempts/1) passed on `c4c0337e3189be1e3b35a4fb84610098b0e22476`, including Java and Node coverage, scenario parity, resource and concurrency checks. This qualification branch includes the already-shipped Core test optimization. [Daymark hosted attempt 52822438848/1](https://github.com/rore/keir-demo-app/actions/runs/52822438848/attempts/1) passed on `a343e26` in **8m49s including queue and setup**, with **22m39s summed job time**. Node: 970 passed, 12 skipped, zero failed. Chromium: 101 and 317 passed. All three required JVM cases ran and passed. The forward and recovery archives and the manifest were rechecked against all 436 and 434 tracked file digests respectively. The exact hosted gate is satisfied; Claude has the live assignment. Live acceptance remains open until its evidence is returned.

## Live acceptance

Claude's independent screen review on `a343e26` returned **HOLD**, with zero paid Sends and zero provider calls. Both collection journeys, cutoff displacement, settings and restore passed offline. W43 blocked because Studio's normal examples omitted the approved order and exposed raw date numbers. W44 blocked because the 250-task cap made rows look actionable and offered a retry that could not complete the scan. W45–W47 cover project group display order, rule wording and the unchanged-placement count. Keep all paid checks for the exact corrected successor after its hosted gate. W48 and W49 remain deferred; real phone and screen reader remain untested.

The exact successor is [`1e5c839`](https://github.com/rore/keir-demo-app/commit/1e5c839e9deb2de5bd9d6191b6066b36994423f8). Studio now shows expected order with task names, priority and readable dates. Capped views explain the limit, point to project Tasks and show no unusable row actions or retry. Project groups display in name order with stable ID ties; checked group identity is unchanged. Rule wording and the displayed unchanged-placement count were corrected. The normal Studio screen passed at 1280×720, 390×664 and 844×390, with no sideways overflow; the capped Tasks screen and end-to-end collection API test also passed. The forward archive (436 files) and unchanged recovery archive (434 files) were verified against manifest SHA-256 `1498ca91502e627cf22e27f441ec9ebf5163726b8bcb4e34947ea7bf9f5213f2`. Clean offline install, build and all nine distribution checks passed on the forward archive. [Hosted qualification](https://github.com/rore/keir-demo-app/actions/runs/52825848031) and Claude's focused offline screen recheck are pending.

Use the normal Studio and Tasks screens on the exact qualified package, with fresh private synthetic data and independent expected outcomes.

| Send | Frozen request | Expected result |
| --- | --- | --- |
| M3-A | “Show my open tasks in High, Normal, then Low priority. Within each priority, put the earliest due date first and undated tasks last. Do not show completed tasks.” | Two same-priority tasks with the same date tie by task ID. A later-due High task and undated High task stay ahead of dated Normal and Low tasks. Completed tasks stay hidden. Exact checked preview and Live show the same order after reload. |
| M3-B | “Show the latest ten completed tasks in each Personal project. Sort by newest completion time first, then by title if the completion times tie. Don’t show open tasks.” | Two groups have 12 and 3 matches and display 10 and 3. A completed item from a newly available project appears without editing the saved view. A late winner takes a displayed place, and the displaced row cannot open from the view. |
| M3-C | “Revise this view to order by the date I plan to start a task, keeping the rest the same.” | Daymark has no planned start date. It may ask whether due date would work, but it must not prepare a substitute, start a save or change the prior view. |

Keep the two views separately selectable. Check a project exclusion without AI. Verify unchanged executable bytes, new native evidence, separate approval and exact restore. Compare cutoff and relative order on the same authorized snapshot. Retain behavior, promise, proof and clarity grades separately, as well as usage and observed cost. Stop the live sequence on the first supported-request failure or silently weakened unsupported request.
