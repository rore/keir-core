# Compile altered copies together and reuse the example verifier

<!-- agent-workflow:start -->
**Outcome:** Reduce the time spent checking proposed rules and let other hosts reuse Core's decision about what the examples prove.

**Target:** Core `0a4b9dde90d807ecd7c7dd2e428a4b984369191c` and Demo `23ac909f42b9964762c118f51925fea8dfc98d62`.

**Scope:** Batch compilation of altered copies, then move the example verification loop and verdict into Core. Include host integration, packaging, documentation and regression tests.

**Constraints:** Preserve compiler and runtime semantics, host authority, bounded work, fixed expectations and the one correction per Send. No direct artifact edits, new mutations, persistent process, live AI, publication or preview changes.

**Completion criteria:** One JVM for a nonempty set of altered copies with CLI parity and lower measured latency. Reusable verification with matching outcomes and ordered gaps for Personal, Team and JVM inventory. Run a case when invocation evidence is absent.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Reduce the time spent checking proposed rules and let other hosts reuse Core's decision about what the examples prove.","scope":"Batch compilation of altered copies, then move the example verification loop and verdict into Core. Include host integration, packaging, documentation and regression tests.","constraints":"Preserve compiler and runtime semantics, host authority, bounded work, fixed expectations and the one correction per Send. No direct artifact edits, new mutations, persistent process, live AI, publication or preview changes.","completion_criteria":"One JVM for a nonempty set of altered copies with CLI parity and lower measured latency. Reusable verification with matching outcomes and ordered gaps for Personal, Team and JVM inventory. Run a case when invocation evidence is absent."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** The compiler wrapper, authoring module and tests fall in gray zones. Two repositories share a decision that can block a proposal. Compiler semantics, runtime authorization and approval contracts remain unchanged.

**Discovery:** Core `authoring/review.mjs` produces altered sources. Demo `src/mini-app-examples.mjs` checks the originals and uses three workers, but `src/mini-app-preparation.mjs` queues compilation on one compiler. `src/compiler.mjs` starts a JVM per copy. `src/mini-app-authoring.mjs` decides which gaps block. An absent invocation list currently skips replay. The [verification contract](../../docs/specs/host-semantics.md#describe-a-program) requires a known contradiction.

**Material assumptions:** The pinned compiler CLI JAR supports its public Java API. A separate small launcher can use that API with the existing Java 21 requirement. Stop for review if a new prerequisite, changed pin for the compiler, relaxed limit or other change in verdicts is necessary.

**Plan:** Use two separately measured local checkpoints as described [below](#implementation-plan). Keep the compiler wrapper and the host callbacks small. Verify each step before replacing the next part.

**Verification plan:** Batch parity → compare valid bytes and rejected codes and paths to the pinned CLI, including valid/rejected/valid, multiple definitions, no jobs and simultaneous callers.
Resource safety → test pin mismatches, cancellation, timeout, bad or incomplete output, per-job and total limits, cleanup and subsequent slot ownership.
Speed → count launches and time the same scripted Personal, Team and two-event cases before and after on the same machine, excluding provider time.
Verifier parity → compare failures, decisions and ordered gaps on the same Personal, Team and JVM inventory examples before and after extraction. Exercise missing evidence separately.
Integration → check packet integrity and replacement, affected compiler, proposal, retry and host tests, relevant docs and both complete diffs. Record exact snapshots and independent result review.

**Plan review:** Agent technical review: [independent plan review](#plan-review) on both target revisions. GO after amendments.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation plan

1. **Compile the copies together.** Leave original compilation and baseline checks first. For a nonempty pass, stage a small Core launcher packaged separately from the unchanged `0.5.0` compiler. Pin its bytes and provenance in Demo's `vendor/` using the existing distribution pattern. Document a reproducible build from Core source. Call `KeirCompiler.compile` for each job in one short-lived JVM. Use host-generated indices and private files in the existing staging directory. Bind each input to its own trusted definition and each result to its job. Preserve the single compiler slot and queue, input and output bounds, restricted environment, cancellation and cleanup through child close. Bound total work and respect the remaining deadline. A normal rejection affects only its copy. Treat malformed, incomplete or ambiguous batches as unavailable. Never count an error as proof. Keep a snapshot of this step for comparison.
2. **Move verification to Core.** Export the verifier alongside `alteredPrograms` in the existing pinned authoring packet. Update the edition 3 manifest, checks, host loader, fixtures and host guidance together. The host supplies trusted definitions, compilation and isolated case execution. Core checks the originals, selects cases, tests copies and classifies failures and blocking and nonblocking gaps. Skip only when reliable invocation records exclude the changed entrypoint. With missing records, run the case. Test missing records separately from a trustworthy empty list. Preserve order and distinguish unknown results from all examples passing. An unproved `never` blocks. Daymark keeps native behavior, permissions, wording, the correction budget, storage, confirmation, approval and activation. Replace its loop and duplicate verdict logic after comparison. Retain regression fixtures, not a second production verifier.

## Plan review

The independent reviewer confirmed Elevated / Large on the target revisions and requested these amendments before implementation:

- **Evidence.** For originals, a mismatch with any unknown row is unavailable and cannot justify replacing saved examples. On a copy, a known contradiction still proves a difference if another row is unknown. A malformed or foreign report proves nothing. Where invocation records are required, preserve the host's rejection of missing or invalid evidence. Where optional, replay on absence and skip only on a validated complete list excluding the entrypoint (including `[]`). Keep expectations out of the native observer. Test each case, stale context and cancellation.
- **Limits.** Keep the 60-second copy budget running through queue wait, staging, launch and replay. At slot acquisition cap the batch at the lesser of the remaining time and the configured compiler limit (at most 10 seconds), including staging. Enforce per-job 64 KiB source and model, 1 MiB artifact and 16 KiB diagnostics, plus bounded job count and total bytes before allocating or writing, including in the launcher. Measure a large admitted candidate before fixing aggregate limits. Preserve support for admitted inputs: stop and report any narrowing before adopting it. Never drop excess jobs. Test a queued single compile, cancellation and recovery, and slot retention after failed cleanup.
- **Failure semantics.** Preserve individual rejections and their neighbors. A malformed, timed-out or interrupted batch provides no usable evidence. An unknown `never` must still block. Unlike independent invocations, losing the batch could also lose unrelated valid results. Verify this explicitly and flag any material availability change before accepting it. Do not retry ambiguous output as proof or silently weaken a check.
- **Packages and hosts.** Compare baseline, batch-only and final snapshots with the actual vendored compiler, rebuilt launcher and clean exported packet. Check mismatched packets disable authoring safely. Use `tests/fixtures/jvm-lot-host.mjs` with Core `examples/java-host/lot-verification` and the pinned Java runtime 0.5.1. Run the inventory case in `tests/host-semantics.test.mjs` and exercise the same host through both verifiers. Hosted checks skip this setup. Count observer launches separately from compiler launches. Keep test expectations intact when adapting injection points.

The independent reviewer accepted the amendments for local baseline measurement and implementation. The [owning feature](../../roadmap/features/checked-authoring-review.md) covers the broader authoring work. This task uses isolated data and scripted replies.

## Implementation

The batch-only checkpoint is Core tree `9c4d0c10446b80203ecd28d9683ec4f83fc916cb` (without this record) and Demo tree `c471774b105cade6a3dfe584d794905ca3fec35b`. The implementer compared 19 scripted messages with the baseline: eight Personal, seven Team and four JVM inventory. Decisions, proposals, ordered gaps, rule text and assistant follow-ups matched. The JVM observer ran the same number of times.

The combined checkpoint is Core tree `3c9f489d6c5c69c0ac46f01aa91141f11e3b8ce4` (without this record) and Demo tree `695edb435848543ef0b594b76a82d1487d2c697b`. The same 19 messages matched across all three versions. Core now exports `verifyExamples` in the edition 3 packet. Daymark delegates the loop and verdict. Both sides count batch framing against the output limit. The host checks aggregate input before copying it and includes staging in the deadline.

| Message | Compiler launches | Median before | Batch only | With Core verifier |
| --- | ---: | ---: | ---: | ---: |
| Personal follow-up | 4 → 2 | 2,527 ms | 1,502 ms | 1,540 ms |
| Team linked review | 8 → 3 | 5,901 ms | 3,272 ms | 3,385 ms |
| Personal two events | 8 → 3 | 5,202 ms | 2,755 ms | 2,638 ms |

Three rounds alternating versions on one Windows machine with Java 21, excluding provider time. These replace separate runs that overstated the gain. The largest measured set had 778 copies and took 5.1–5.9 seconds to compile. This does not establish a maximum across machines or rules.

**Failure decision:** Previously a timeout or crash on one launch left other copies testable. The user selected “Stop on failure (Recommended)” over individual retries after reviewing that a failed batch can block an otherwise valid proposal. Discard the whole batch after a crash, timeout or incomplete response. Never use partial results or retry individual copies. An untested `never` blocks the proposal. A normal compiler rejection still affects one copy.

## Verification

On the combined checkpoint, the implementer reports 906 Demo Node tests passed and 13 skipped. Twelve opt-in tests passed separately. The remaining skip requires POSIX file modes. All 370 browser checks passed with the real packet and JVM fixtures. Core passed 48 authoring checks, two launcher tests and the public contract check. Linux, other JDKs, the hosted workflow, live AI and full Core runtime suites were outside this local run.

After the review corrections, the implementer ran 49 Core authoring tests, 23 companion checks, the public contract check, 91 Demo Node tests and 56 browser tests with the real packet. All passed. The new tests failed on the earlier code and caught nine deliberately introduced errors. All 19 messages still matched the baseline. A clean packet export loaded, and mixing the new and previous versions disabled authoring. The full suites and timings above were reused.

## Result review

The reviewer independently rebuilt the pinned launcher, matched its source and JAR digests, loaded the candidate packet and checked both a thrown batch and an incomplete batch. Neither replayed partial results. Both returned `UNAVAILABLE` for an untested `never`.

The reviewer also exercised the launcher's 64 MiB output ceiling directly. A first stress run with 6,717 full compiles hit the test harness timeout. A smaller run with 4,135 long diagnostic frames crossed the same ceiling. The launcher exited with code 2 after writing 67,062,368 bytes, below the 67,108,864-byte limit. The host must discard that output.

**Initial review: amend.** On Core `3c9f489d` and Demo `695edb43`, two reviewers reproduced a late result proving a copy after its deadline. The independent technical reviewer also found that a later mismatch could override a thrown observer error on the same copy. A separate probe showed the reusable verifier accepting inconsistent failure reports.

The amended [host example](../../docs/specs/host-semantics.md#check-what-the-examples-show) fixes the expected bundle and case identities before observing the result. The reviewer loaded packet `sha256:6054974140d4ec56be8fa55450d7ccfd753f0b3e4cf364490ea3459f9db35422` through Daymark. All ten independent probes passed. Late results, thrown errors and malformed observations leave the copy untested. A valid unknown observation still allows a later known contradiction. Neither a failed nor an incomplete batch triggered individual retries.

Agent technical review: Independent review of the [combined implementation](#implementation) and the corrections above. **GO for local acceptance.**
Reviewed revision: e5217018277f52ca4f203fcc458574ea1885fc22
Verification adequacy: The reviewer matched the Core module and manifest to the pin in Demo tree `549906192f0c9eb5b80c75c72033f0c664f95e34` and accepted the [verification evidence](#verification). The Core tree excludes this record.

## Integration

The user authorized integration on 25 December 2026. Both commits were verified on `main`: [Core `48d7054`](https://github.com/rore/keir-core/commit/48d7054448aa68f958598ee0b016416a7587c52c) and [Demo `eceb45d`](https://github.com/rore/keir-demo-app/commit/eceb45db8a24a23bad880faa2b12689e983a95dc). Demo's only change since review was to record the verified launcher status and Core revision in `vendor/compiler-batch-provenance.json`. The source digest matched that revision. The packet selector resolved it independently.

The hosted [Core contract checks](https://github.com/rore/keir-core/actions/runs/51782318783) passed on Linux with Temurin 21, including the batch launcher, Java and Node regression suites and cross-runtime comparisons. The [Demo checks](https://github.com/rore/keir-demo-app/actions/runs/51782504896) passed, including the build, Node tests, pinned Core packet and browser tests.

**Closed on 25 December 2026.** Both steps are complete. The [owning feature](../../roadmap/features/checked-authoring-review.md#progress) remains open for its other work. This integration did not publish a release.
