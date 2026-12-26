# Clear list conditions in rule reviews

<!-- agent-workflow:start -->
**Outcome:** Read each list condition naturally and see only actual edits when revising an older rule.

**Target:** Core `a000ced1e11c6df97251ab624af896df02452184` and Daymark `71404f66f6ed73c94b6d8687983049efff0685a5`.

**Scope:** Core host vocabulary, review and example gap wording, packet, Daymark tags and revision comparison, tests and documentation.

**Constraints:** Keep approved text, semantic versions, approval gates, compiler, execution and example verdicts unchanged. No paid calls or live changes.

**Completion criteria:** Both polarities read correctly with defaults and overrides. Older wording alone creates no difference. Real edits stay visible. Both repositories verify the same packet.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Read each list condition naturally and see only actual edits when revising an older rule.","scope":"Core host vocabulary, review and example gap wording, packet, Daymark tags and revision comparison, tests and documentation.","constraints":"Keep approved text, semantic versions, approval gates, compiler, execution and example verdicts unchanged. No paid calls or live changes.","completion_criteria":"Both polarities read correctly with defaults and overrides. Older wording alone creates no difference. Real edits stay visible. Both repositories verify the same packet."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Both path sets include gray files. Two repositories share the wording used to approve programs.

**Discovery:** Core `authoring/review.mjs` renders membership for rules and gaps. The semantics reader tracks names but needs field types for list validation. Daymark `src/web/rule-changes.ts` skips identical sources but compares sentences inside edited programs. Stored reviews must stay intact.

**Material assumptions:** The exact authorized prior programs can be described using the proposal's packet, catalog and display names. If unavailable, explain that comparison is unavailable. Stop if this requires new authority or changes to approval or execution.

**Plan:** Add optional list-only `contains` alongside `values` in `authoring/host-semantics.mjs`. Require both polarities and exactly one `{#item}` each. Substitute once alongside operation arguments. Default to plural include/do not include. Keep each condition separate. Update the spec and edition 3 manifest. Pin it in Daymark and use “this task is tagged” and its negative. Derive comparison-only wording for the exact saved draft and proposal with the same vocabulary. Preserve historical cards and keep comparison out of execution and provider inputs.

**Verification plan:**
- Membership wording and logic → Core reader and renderer tests for invalid shapes, literal markers, argument collisions, both polarities, grouping, gaps and randomized truth checks.
- Same packet → load through Daymark, check both catalogs and build.
- Exact comparisons and gaps → scripted revisions for an old rule, changed action, changed condition, unavailable and stale bases, and same-worded copies. Check Personal and Team in the browser at both widths.
- Scope → check both diffs and workflow reports.

**Plan review:** Agent technical review: [plan review](#plan-review). GO after both amendments.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

Independent review of both target revisions confirmed Elevated risk. Two amendments:

- Build a transient comparison only on reading a confirmable proposal, after the saved revision and version match its base. Read that draft using the authorized adapter. Render both sets with the same packet, current scoped catalog and names. Require the proposal rendering to match its displayed review. Check the base version against the UI's saved card. Skip fresh starts. A stale proposal stays unavailable. On a comparison failure show a notice without changing confirmation. Test advancing the draft, unavailable comparison and unchanged historical text alongside action and condition edits.
- `mini-app-authoring.mjs` identifies open copies by displayed text. Use their positions in the deterministic altered list for the same programs, restoring the provider and display text separately. Test two same-worded mutations with only one open on retry. Keep Core's verifier and verdict rules intact.

## Implementation

Development only. The next Daymark rollout needs the matching Core packet. Roadmap reconciliation belongs to the manager.

Core: added list validation, single-pass substitution, plural defaults and optional copy IDs for gap matching. The reader and renderer tests passed, including all 3,000 generated conditions. Updated the specification and packet manifest.

Daymark: pinned the packet, added tag phrases and used copy positions for retry and display. The proposal read projects a comparison from the authorized draft after the existing base checks. Only the read response carries it. Added scripted revision and retry checks and updated the browser assertions.

Files: Core `authoring/{host-semantics,review}.mjs` and corresponding tests, `docs/specs/host-semantics.md`, `docs/agents/keir-authoring-skill-v3.json`. Daymark `src/{host-semantics,preparation-packet,mini-app-authoring,authoring-service,shared-completion-authoring}.mjs`, `src/web/SharedCompletionStudio.tsx`, `tests/mini-app-examples.test.mjs`, `tests/e2e/customization-first-use.spec.mjs`, `docs/{ai-authoring,read-extension-lifecycle}.md`.

## Verification

Local trees against the detached targets above: Core `8f16ab2627bf84aa942a3cee2eb6123a707a20a3` (excluding this record), Daymark `dbbd3cb4be4a6d7d0af2b27458dce8ff52e1c40e`. Both diffs passed `git diff --check`.

- Core `node --test authoring/*.test.mjs`: 52 passed. The lot example uses the default. The packet changes host review and verification metadata only. Author instructions, candidate format, language, compiler, runtime and semantic version remain unchanged.
- Daymark loaded edition 3 `sha256:31eb1773c3aeda291d7c7fa06eccb13336886fafc8edda3f3425b5c1ed831d7d` for both scopes. `npm run build` passed with the existing bundle size warning. All five `rule-changes` tests and three new packet tests passed: two negated tags in each scope, retry of only the open occurrence, and a title change with historical wording, unavailable comparison and a stale base.
- Scripted Playwright `customization-first-use.spec.mjs` Personal first use and Team Turn off: four passed at 390 and 1440 px. The condition change highlighted only “or” and “and”. The gap named the untested tag. An unavailable comparison showed the notice and still allowed confirmation. Team showed the assignment change.

- The other `mini-app-examples` and `host-semantics` checks passed across runs. Of 42 checks, 39 passed together. The name projection and added failing example tests each saw one request instead of two during concurrent testing. Both passed on an isolated rerun without changes. The skipped inventory test passed separately with the pinned Java 0.5.1 runtime and Core lot fixture.
- Redline returned GRAY for both complete path sets. Neither had additional checkpoints. The existing Core roadmap item remains in progress.

## Result review

Agent technical review: Independent review of both [verified trees](#verification) against their recorded bases. GO for local acceptance. Risk remains Elevated.
Reviewed revision: 8f16ab2627bf84aa942a3cee2eb6123a707a20a3
Verification adequacy: The reviewer confirmed the manifest and Daymark pin agree, inspected both diffs and accepted the wording, saved review, stale base, approval and retry checks on Daymark tree `dbbd3cb4be4a6d7d0af2b27458dce8ff52e1c40e`. The reviewer relied on the recorded behavioral runs.

## Integration

The user requested integration on 26 December 2026. Completion requires both changes on `main` and a verified packet match. The Core change applies over `8256186` with the same reviewed files. The intervening changes concerned other task records and the design guide. [Daymark `06e1ee7`](https://github.com/rore/keir-demo-app/commit/06e1ee7bb8e8e9da02f453b121eec54a6cda30d5) has the reviewed tree. Publish Core first so Daymark can resolve the packet by digest. The manager owns the broader roadmap and live acceptance. No paid calls or live updates.
