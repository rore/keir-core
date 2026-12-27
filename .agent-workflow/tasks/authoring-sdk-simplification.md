# Simplify the authoring SDK after 0.5.2

Follow-up to the [published SDK pilot](../../roadmap/features/authoring-sdk-pilot.md).

<!-- agent-workflow:start -->
**Outcome:** Hosts can use the authoring SDK without implementing monetary accounting. Daymark retains its configured spending protections, and Seerr authoring cannot roll back native request writes.

**Target:** Core authoring SDK, Daymark and the local Seerr pilot.

**Scope:** Move spending policy out of the generic authoring flow; fix optional correction fallback, unsaved follow-up context and public TypeScript declarations; isolate Seerr policy checkpoints from native transactions; verify staged packages in both hosts.

**Constraints:** Keep existing Daymark caps, limits, authority, receipts, saved state and unknown-dispatch holds. Use scripted transport. Publish only the corrective SDK on GitHub Releases and adopt it on Daymark main and local-only Seerr. No live changes, paid calls, registry publication or upstream Seerr changes.

**Completion criteria:** An installed minimal SDK host can veto dispatch, observe usage and complete the checked lifecycle. A valid first offer survives an unavailable optional correction only while current. Daymark accounting and retained revisions pass regressions. Seerr policy and native transactions stay independent and missing selection fails closed.

**Requirement baseline:**
{"source":"work-record-initial","outcome":"Hosts can use the authoring SDK without implementing monetary accounting. Daymark retains its configured spending protections, and Seerr authoring cannot roll back native request writes.","scope":"Move spending policy out of the generic authoring flow; fix optional correction fallback, unsaved follow-up context and public TypeScript declarations; isolate Seerr policy checkpoints from native transactions; verify staged packages in both hosts.","constraints":"Keep existing Daymark caps, limits, authority, receipts, saved state and unknown-dispatch holds. Use scripted transport. No live changes, paid calls, upstream Seerr changes or new publication under this assignment.","completion_criteria":"An installed minimal SDK host can veto dispatch, observe usage and complete the checked lifecycle. A valid first offer survives an unavailable optional correction only while current. Daymark accounting and retained revisions pass regressions. Seerr policy and native transactions stay independent and missing selection fails closed."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-pilot"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Unclassified SDK and host paths affect spending, persistence and public contracts. Three checkouts and separate SDK and host verification are required.

**Discovery:** The loop and generic store duplicate Daymark's transactional allowance. The native provider can report a busy local slot before reaching fetch, but Daymark currently retains the hold. The generic SDK does not expose its unsaved offer to a follow-up Send. Seerr currently awaits an authorization callback inside a transaction on the native request connection.

**Material assumptions:** Daymark's existing dispatch ledger can remain authoritative with no schema or historic changes. Seerr's pilot uses file-backed SQLite, and existing checkpoints can stay in that same file on a second connection. If the same file cannot provide safe transaction isolation or a clean lock rejection, return the affected work to planning.

**Plan:** Remove required money fields from the Core loop, provider and new snapshots. Preserve token accounting and append admission, dispatch and result checkpoints, including bounded usage on successful provider results. Use one optional pre-dispatch authorization/veto for the public SDK and preserve Daymark's atomic reservation at its existing dispatch checkpoint. Move tariff/configuration logic to Daymark; let the built-in provider optionally expose normalized billing inputs to the host so estimates and settlement stay host-local. Only the built-in adapter's proof that it rejected a busy slot before fetch may record a new provider rejection and release exactly that provisional hold, atomically recording zero effective allowance consumed for that row. Plain errors, uncertain dispatches, interruptions and historical records retain existing handling. Retain a passing optional-correction fallback only for a known veto or provider failure with fresh authority, draft and a settled journal; an uncertain provider attempt remains recorded as UNKNOWN and held. Preserve explicit withdrawal by invalidating examples. Include only valid bounded unsaved source in follow-up context, invalidating the old confirmation. Align exported TypeScript declarations with the supported inputs and entrypoints.

In Seerr, use a dedicated `node:sqlite` connection to the existing file and table for each short operation. Await the SDK's authorization and command validation outside the write transaction. For the HTTP route, read committed admin and persisted session state on the dedicated connection, and repeat both checks synchronously inside the same `BEGIN IMMEDIATE` transaction as the sequence/receipt validation and append. The committed state in that write transaction decides permission: a revocation committed first blocks append; a concurrent native writer that already holds the lock causes a clean refusal. If append commits first, later revocation does not undo it. Use the existing Seerr permission bit and session expiration/deletion semantics. Fail closed on unavailable storage or locks. Accept existing snapshots with valid monetary fields alongside new snapshots with no money; do not rewrite history. Preserve phase, receipts, selected source and evidence on reopen.

**Verification plan:** Pack and install locally, typecheck a strict host and prove real compilation with scripted Send → Confirm and check → Approve → Turn on → selected → disable; assert stale, changed evidence/catalog, no dispatch on veto, usage checkpoints, offer follow-up and fallback/withdrawal/cancel cases. Run Daymark allowance regressions for capped dispatch, adapter-proven busy (no fetch and zero allowance consumed), uncertain holds after reopen/replay, cancellation and retained receipts. In Seerr exercise a held native write with rollback or commit, a native write while policy authorization waits and is denied, and permission/session revocation between initial authorization and append. Assert persisted native rows and selection on both paths. Reopen a mixed old/new policy database after appending to an existing active revision and receipt. Verify missing latest selection before saves/subscribers. Verify both consumers against the same candidate bytes.

**Plan review:** Agent technical review: independent review of the plan against Core `63864be`, Daymark `161a3ca` and Seerr `e448515`. The reviewer confirmed the revised busy settlement, SQLite authorization boundary and mixed snapshot plan; no remaining blockers.

**Approvals:** The approved corrective scope moves spend policy out of the SDK, preserves configured caps, and requires that a proven local busy slot consume no allowance. No prior uncertain hold may be settled.

**Behavior changes:**
[{"target":"task-context.constraints","classification":"requirement-change","before":"Keep existing Daymark caps, limits, authority, receipts, saved state and unknown-dispatch holds. Use scripted transport. No live changes, paid calls, upstream Seerr changes or new publication under this assignment.","after":"Keep existing Daymark caps, limits, authority, receipts, saved state and unknown-dispatch holds. Use scripted transport. Publish only the corrective SDK on GitHub Releases and adopt it on Daymark main and local-only Seerr. No live changes, paid calls, registry publication or upstream Seerr changes.","reason":"The owner approved completing delivery after local qualification.","impact":"Publish the verified SDK as a separate GitHub release and update the two authorized consumers.","alternatives":"Retain a local candidate or build an unnecessary replacement Core runtime release.","authority":{"scope":"task","name":"task-owner"},"approval":{"by":"user","reference":"Owner continuation after the recommendation to merge the corrections and release the updated SDK","verbatim":"let's finish this e2e"}}]

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Baseline: Core `63864be`, Daymark `161a3ca`, local Seerr `e448515`. Independent plan review passed.

Baseline Daymark agent, provider, config and Studio turn suites: 92 passed offline.

The first installed candidate passed the seven Seerr store, adapter and pilot checks. Daymark's busy-slot test caught an attempted change to the immutable reservation receipt. The fix keeps that receipt and excludes the proven rejected dispatch from allowance when settling it.

The local `@keir/authoring` `0.1.1` candidate uses the published 0.5.2 compiler and batch launcher, runtime and edition-3 packet. Candidate archive SHA-256: `68ca38b06dd1b79dc03cc01375006f0cc58e8c4eaa47ea0e27e2097fedcbfcf8`. The isolated install passed strict TypeScript and the checked lifecycle without React, including veto, token usage, follow-up context, two compiler modes, stale input, evidence and catalog refusal, and disable.

## Evidence

- Core: all compiler, launcher, notice and packet assets in the candidate match their published counterparts byte for byte. Eight release-verifier tests passed.
- Daymark: frozen offline install, build, 142 focused Node tests and 13 Chromium continuous-authoring checks passed against the same SDK archive.
- Seerr: frozen offline install, seven focused store, adapter and pilot tests and both TypeScript checks passed against the same SDK archive.

Independent result review found a stale Send append after the catalog changed and a possible replay of a pre-fetch busy error by transport. Send now revalidates the catalog in every append callback, including completion. The provider binds diagnostic proof to the request and treats a failure thrown by fetch as a transport attempt. The revised candidate SHA-256 is `f00b332b178bb6bfd4c74e3741520e9f0e0d18afc53d25acccdbda0bec77a72a`.

The revised SDK passed installed strict typing and the real lifecycle with the new catalog-append regression. Daymark passed its frozen install, build, 102 focused tests and 13 Chromium tests with the revised bytes. The earlier build also passed 37 retained-work and settings checks; the review fixes do not change their readers or settings. The revised Seerr archive passed the frozen install, both TypeScript checks and all eight tests, including both policy revisions in Chromium. Both consumer archives match the revised candidate exactly.

## Result review

Agent technical review: independent result review and follow-up of the two regressions described above. Both original reproductions now pass.

Reviewed revision: Core `63864be`, Daymark `161a3ca` and Seerr `e448515` with the corrective diffs and the revised archive pinned above.

Verification adequacy: the targeted tests exercise the original stale append and transport replay faults, and the reviewed Seerr store tests exercise the committed permission and session checks, lock contention and selection preservation. The revised consumer reruns passed.

## Delivery

Local qualification passed. The owner then approved integration and GitHub delivery. Publish SDK 0.1.1 independently, with its verified Core 0.5.2 inputs, and retain the published 0.5.2 release intact.

The qualified Windows archive's text sources match the staged Core blobs after CRLF normalization. Its license and embedded compiler, launcher, notices and packet match the earlier release bytes. Keep the qualified tarball unchanged for distribution.

[Authoring SDK 0.1.1](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.1) is published from `561332b4d3e15e1c079ca6805783048888234d67`. The draft and a fresh published download matched the staged archive and checksum. The Core 0.5.2 release and tag remain intact. Core [release packaging](https://github.com/rore/keir-core/actions/runs/52103601343), [workflow validation](https://github.com/rore/keir-core/actions/runs/52103601256) and [CodeQL](https://github.com/rore/keir-core/actions/runs/52103600539) passed.

Daymark adopted the SDK at `b18d8267cd77657eb67e8a284348e015c789e7ef` on `main`. [Hosted Daymark verification](https://github.com/rore/keir-demo-app/actions/runs/52103825719) passed: 935 Node and 398 browser checks, with 13 Node and two browser skips. The committed SDK and runtime equal the published bytes in both Daymark and the local-only Seerr integration. The original Seerr pilot and Core 0.5.2 integration remain available.

### Daymark rollout

After repository integration, the owner approved “Update + live test”: restart the designated local demo on the hosted-checked build, retain its URL, settings and data, and have an independent reviewer test new synthetic Personal and Team rules and revisions through Studio and Tasks. Use at most $4 incremental estimated cost plus unresolved holds, allow for both dispatches before every Send, and keep the existing cap. Disable only the test rules and retain test history. No live Seerr activity is authorized.

Both the candidate and previous build served exact assets and opened the rehearsal copy without changing the database or Assistant settings. An actual live restart uses a fresh verified backup. The owner selected “Test as shipped (Recommended)”: use the shipped `high` reasoning effort without changing configuration. The original shared $4 allowance still covers both journeys, corrections, retries and holds.

Plan four Sends total: one initial request and one revision per scope. At the shipped reserve of $0.485376 per dispatch and a maximum of two calls per Send, the four Sends can reserve at most $3.883008. Read the shared incremental allowance and confirm capacity for both calls immediately before each Send. Do not begin another turn until the previous one settles.

The exact hosted-checked build is running at the usual local demo URL. A fresh backup verified immediately before restart. The new build serves exact staged assets, all 38 tables and the Assistant settings matched the backup, and all three demo accounts could read saved work. The compatible rollback is `161a3ca`, rehearsed on a copy.

Independent live acceptance passed on `b18d826`. Both scopes went through Send, Confirm and check, Approve, Turn on, ordinary Tasks, material revision and Turn off:

- Personal: the first version blocked specimen-tagged tasks with blank notes while the controls saved. The revision accepted blank notes only with the exact waiver tag; missing and look-alike waivers still blocked.
- Team: the first version created one correctly linked child for tagged high-priority tasks. The revision also did so for new tagged normal-priority tasks. Low-priority and untagged controls stayed unchanged, and the revision did not backfill earlier tasks.

All four versions were checked in Studio at 1440px and 390px with examples open. Test rules were turned off and test history was retained. Independent and delivery readback confirmed the original active selections were identical to the backup. Assistant settings remained unchanged. Four sequential Sends cost **$0.420748 estimated**, with **$0 unresolved holds** and no active requests at closeout. Twenty reviewer captures and their checksums were preserved locally.

**Separate open live finding:** On the same build, a Team rename was offered but not confirmed. After a typed acknowledgment, the assistant incorrectly said the revision was saved and checked. Studio returned Review to the active version; the unsaved offer was still in history, and authoritative readback showed no new draft or check receipt. The active version did not change. This path was outside the passing synthetic walkthrough. See [checked authoring follow-up](../../roadmap/features/checked-authoring-review.md#follow-up).
