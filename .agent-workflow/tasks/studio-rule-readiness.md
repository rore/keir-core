# Wait for the saved Rule control in the Studio browser check

<!-- agent-workflow:start -->
**Outcome:** The hosted Studio check reliably exercises the real Rule control and its unobscured decision, including in a short window.

**Target:** Daymark `dda63f434bc93370d880f36c936e9afef7c52b3f`; Core `0d72e1752210736ef53c8a6eb28058f19fcb0e6f`.

**Scope:** One readiness correction in `tests/e2e/studio-business-understanding.spec.mjs`.

**Constraints:** Test only. Preserve all widths, click and focus checks, held source and proof requests, reading continuity, no-write assertions and existing time limits. No preview or provider changes.

**Completion criteria:** At narrow widths the test waits for and clicks the saved Rule control. The existing wide layout can open the Rule directly. All existing held-response and continuity checks pass.

**Requirement baseline:** {"source":"Studio release hosted verification","outcome":"The hosted Studio check reliably exercises the real Rule control and its unobscured decision, including in a short window.","scope":"One readiness correction in `tests/e2e/studio-business-understanding.spec.mjs`.","constraints":"Test only. Preserve all widths, click and focus checks, held source and proof requests, reading continuity, no-write assertions and existing time limits. No preview or provider changes.","completion_criteria":"At narrow widths the test waits for and clicks the saved Rule control. The existing wide layout can open the Rule directly. All existing held-response and continuity checks pass."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:extension-studio-design"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** The single test file is gray under Core's Redline policy and protects a user-facing Studio journey.

**Discovery:** [Hosted run 51963242172](https://github.com/rore/keir-demo-app/actions/runs/51963242172) passed 393 browser cases, skipped two, and failed at the immediate visibility probe for the saved Rule control at 683×384. The trace shows that saved-rule data had not finished rendering. An unsent draft in the composer can already be visible before that read finishes.

**Material assumptions:** The saved Rule control appears once the saved draft loads. If it remains absent or inaccessible after loading in a supported narrow viewport, stop the test-only correction and report the product behavior.

**Plan:** Use a retrying visibility assertion followed by a real click for the Conversation control at every width and the header Rule control at widths up to 900 px. Only the wide header path may rely on the Rule already being open. Do not wait for the held source or proof responses to open the Rule. Keep all downstream assertions and the existing 90-second limit.

**Verification plan:**
- Narrow Rule control, wide automatic opening and continuity → Run the reported focused case on the isolated fixture with all existing viewports and held responses. Inspect the final diff and retain the same protected assertions and timeouts.
- Hosted readiness → Reuse the in-progress combined run for baseline evidence. Check the exact final release revision using its normal integration run.

**Plan review:** Agent technical review: [GO](#plan-review).

**Approvals:** Not required at this risk level; no behavior departure is proposed.

**State:** Ready for review
<!-- agent-workflow:end -->

The [Studio layout](studio-layout.md) and [task edit validation](task-edit-validation.md) records own their respective product changes. The manager owns the backed local rollout after verification.

## Plan review

The architect independently reviewed Daymark `dda63f4` and Core `0d72e17` and gave **GO** at Elevated / Simple. The saved Rule control mounts after the draft loads, and the wide layout hides the header switch from 901 px. The focused isolated case and the normal hosted run on the final release revision are adequate. Independent result review remains required.

## Verification

The build passed. Both browser cases in `studio-business-understanding.spec.mjs` passed. The affected case took 12.4 seconds within its unchanged 90-second limit. It exercised both entry paths at 1440×1000, 320×740 and 683×384 with the source and proof held, actual focus and hit targets, wheel and touch continuity, and no writes.

Daymark `dda63f434bc93370d880f36c936e9afef7c52b3f` plus test-only patch SHA-256 `c5187d69a58373a9c8cb64d605d65658c2e64c1e3f8ff5bc88e3b121cab7eb4d`. Redline reported GRAY with no boundary violations and a schema validation warning. The Work Record checker and `git diff --check` passed.

## Result review

Agent technical review: **GO for integration with the combined release.**

Reviewed revision: patch SHA-256 `c5187d69a58373a9c8cb64d605d65658c2e64c1e3f8ff5bc88e3b121cab7eb4d` on Daymark `dda63f4`.

Verification adequacy: The architect matched the patch to the working diff and confirmed that only the named test file changed. The Conversation entry at every width and the narrow header entry wait for and click the real control. The wide header entry verifies the switch is attached but hidden and exercises the already-open Rule. Both held reads still gate approval. Focus, hit targets, reading position, draft retention, no writes and the 90-second limit are preserved. The reviewer inspected both passing cases, six captures and the unobscured 683×384 header render. The normal hosted check remains due on the exact combined revision.

## Integration

[Daymark `076123e`](https://github.com/rore/keir-demo-app/commit/076123ec9cbc16e8da80e17bfd5828ea1ca9a72e) includes the reviewed readiness patch. The [combined review](studio-release-polish.md#result-review) covers its rerun with the updated header.
