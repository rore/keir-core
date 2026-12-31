# Fail closed at the SDK host boundary

<!-- agent-workflow:start -->
**Outcome:** The Core Authoring SDK honors host denials and returns definitive collections only for the bounded snapshot checked before expiry.

**Target:** Core `b8b9d4e2b3959c4909033230a02179ef2a82066e`; `docs/internal/authoring-sdk-host-boundary.md`, phase 1.

**Scope:** Explicit `false` for SDK authorization and snapshot freshness; captured collection inputs, validated clocks and expiry before disclosure; focused checks and matching callback declarations.

**Constraints:** Preserve throwing and successful void callbacks, separate SDK entry paths, retained approvals, host-owned authority and existing collection limits. No comparison or application edits, package publication, rollout or provider spending.

**Completion criteria:** Denial or stale scope prevents further disclosure, dispatch or mutation. Collection input changes after an await do not alter selection, bounds or completeness. Invalid clocks fail; expiry after final checks makes a result nondefinitive. Existing successful callers and installed headless use still pass.

**Requirement baseline:**
{"source":"docs/internal/authoring-sdk-host-boundary.md#1-close-the-safety-and-comparison-gaps","outcome":"The Core Authoring SDK honors host denials and returns definitive collections only for the bounded snapshot checked before expiry.","scope":"Explicit `false` for SDK authorization and snapshot freshness; captured collection inputs, validated clocks and expiry before disclosure; focused checks and matching callback declarations.","constraints":"Preserve throwing and successful void callbacks, separate SDK entry paths, retained approvals, host-owned authority and existing collection limits. No comparison or application edits, package publication, rollout or provider spending.","completion_criteria":"Denial or stale scope prevents further disclosure, dispatch or mutation. Collection input changes after an await do not alter selection, bounds or completeness. Invalid clocks fail; expiry after final checks makes a result nondefinitive. Existing successful callers and installed headless use still pass."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Corrects enforcement at the SDK authority and evidence boundaries. It keeps the existing host ownership and decision checks. No policy or grant changes.

**Discovery:** Session authorization is already checked at read, replay, dispatch and save boundaries, but `false` is discarded. Component catalog and definition helpers have synchronous scope guards; the turn's `current` predicate already requires exact `true`. Effect preview and reviewed-effect coordination already honor explicit `false` in their guard callbacks. Collection evaluation checks length before awaiting access, but traverses the original records and reads completeness later. It has no final clock check.

**Material assumptions:** The host supplies data-only snapshot records and owns the authoritative scope, revision and freshness checks. Collection expiry yields an incomplete result; denied or stale scope rejects disclosure even when already expired.

**Plan:** Route session checks through one awaited denial guard; make synchronous component checks explicit. Keep storage compare-and-append and provider checkpointing. Capture bounded collection records, completeness and projection inputs before the first await; validate the deadline and clock, recheck freshness and authority after evaluation, and gate definitive disclosure on a final clock read.

**Verification plan:**
- Authorization → Exercise createAuthoring read, replay, pre-dispatch and pre-append with false, throwing and void guards; exercise synchronous component scope checks.
- Snapshot and deadline → Check nested mutation, duplicate and over-bound rows, false/throwing freshness, late denial, invalid clocks, and expiry during final validation and authorization, including empty snapshots.
- Compatibility → Run the affected SDK suite, strict TypeScript and installed headless fixture checks.

**Plan review:** See Plan review below.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Baseline

The authorization and collection paths were inventoried on verified `main`. All ten existing collection, comparison, effect-preview and reviewed-effect tests passed on that base.

## Plan review

Agent technical review: Architecture GO on Core `b8b9d4e` and Work Record SHA-256 `0ab79eddd633e4ae1277c089ae428a4e740ad02b86754f981bd578a50fa9bc8c`.

Elevated/Moderate. Preserve method receivers and the store's void-or-throw verifier. Synchronous component guards reject thenables. Capture per-record copies, projection and expiry; validate the bound clock even on empty snapshots. Late denial or staleness rejects; expiry alone keeps prior counts without a definitive result.

## Implementation and evidence

Exact source tree `8246feb7439f12088effc36106bbabc65fb4f1f0` implements the guard contracts without changing the turn freshness predicate or receipt format. The collection owns its captured inputs and per-row results. A bad clock reading invalidates the collection even if the evaluator handles the immediate error. Tests cover refusal before provider dispatch and SQLite write, retained receipt after a committed response is denied, replay authorization, component thenables, nested aliases, and expiry after the last check.

All 70 authoring and SDK unit tests, all 21 installed headless tests and strict TypeScript passed on `8246feb`. Redline reported Gray without boundary violations. Independent review held that tree for three collection edges: a caught clock exception could be forgotten, structured-cloned data could retain shared memory, and synchronous growth during capture could exceed the initially checked record count.

The corrected tree `727a7cf2c7b8c76d2c35e0654098130d9e1a12ec` latches thrown clock failures, rejects shared memory in cloned collection data, and captures a fixed raw count before traversing records. New controls cover clock recovery after a caught exception, backed views and nested shared buffers, ordinary typed-array data, and count changes during capture. All 71 unit tests, nine installed collection tests and two installed planned-task tests passed. Of 87 installed SDK files, only the README and collection implementation changed from the earlier candidate; runtime bytes and TypeScript declarations matched.

## Result review

Agent technical review: Independent architecture GO on the full change and the three-file correction after `8246feb`.

Reviewed revision: `727a7cf2c7b8c76d2c35e0654098130d9e1a12ec`.

Verification adequacy: The review confirmed session and component guards, SQLite verification and replay, captured record identities and final expiry. Independent probes cleared all three collection findings and confirmed ordinary cyclic byte data remains isolated and definitive. The matching installed archive passed the collection and planned-task tests; the earlier headless and strict TypeScript evidence still applies to the unchanged guard code and declarations.
