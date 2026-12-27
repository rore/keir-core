# Shared authoring SDK pilot

<!-- agent-workflow:start -->
**Outcome:** Daymark and a local Seerr pilot share authoring and Studio. An administrator can change request policy without editing code.
**Target:** Daymark and a local Seerr checkout at 324893f.
**Scope:** Extract the Node authoring package and React components in Daymark. Integrate two creation decisions in Seerr and prove the shared journey.
**Constraints:** Preserve existing permissions, spending limits, evidence, recovery and host authority. Scripted provider only. No registry publication, upstream Seerr submission or live deployment.
**Completion criteria:** Both hosts consume the package. Real compilation and execution show blocked, pending, approved, missing permission and quota cases, plus a cutoff change from 6 to 7. Confirm, check, approve and activate the exact revision.
**Requirement baseline:** {"source":"user-request","outcome":"Daymark and a local Seerr pilot share authoring and Studio. An administrator can change request policy without editing code.","scope":"Extract the Node authoring package and React components in Daymark. Integrate two creation decisions in Seerr and prove the shared journey.","constraints":"Preserve existing permissions, spending limits, evidence, recovery and host authority. Scripted provider only. No registry publication, upstream Seerr submission or live deployment.","completion_criteria":"Both hosts consume the package. Real compilation and execution show blocked, pending, approved, missing permission and quota cases, plus a cutoff change from 6 to 7. Confirm, check, approve and activate the exact revision."}
**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-pilot"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Large
**Reason:** Gray paths, cross-host extraction, isolated opt-in pilot with no live users or data. Preserve native and existing paid paths.
**Discovery:** Daymark's agent uses synchronous checkpoints. Preparation relies on Daymark model and digest helpers. Seerr saves media before the request and subscribers can dispatch externally.
**Material assumptions:** Keep host transactions and current Daymark storage. Use a real asynchronous TypeORM store in the isolated pilot. The host supplies current authorization and isolated observations.
**Plan:** Extract shared turn, catalog/preparation, verification and confirmation steps under Daymark `sdk/` with existing `src/` callers. Share composer, review and decision controls from `src/web/SharedCompletionStudio.tsx`. Retain Daymark native storage and selection. Package with Core's pinned distribution. In the local Seerr fork add `server/lib/keir/`, admin route/page, `server/entity/MediaRequest.ts` pre-save decisions and tests. Enable on explicit pilot setup only. Bind revision, evidence and activation to current state, use isolated synthetic inputs with the same decision function, fail closed on unavailable policy and preserve native authority. Stop at the creation journey.
**Verification plan:**
- Shared package → pack and install externally, run Daymark authoring-agent, mini-app-preparation, mini-app-examples and studio-confirm Node tests, npm run build and studio-business-understanding Playwright.
- Seerr → server/test/keir-pilot.test.mts exercises real compilation/runtime, TypeORM save and reload, five cases and threshold edit. Assert ordered hooks and identical revision, bundle digest and evidence at check, approval and activation. Reject stale or missing selected policy, cancelled work, mismatched evidence and non-admin edits.
- Native flow → server/test/keir-request.test.mts checks quota before hooks, no permission elevation, no save or subscriber dispatch on denial or missing/stale active policy and matching parent/season status. Exercise the admin page in a browser.
**Plan review:** Agent technical review: independent pilot plan review below.
**Approvals:** User selected this scope. No live changes.
**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

Agent technical review: GO at Core 6df7265 and Daymark c3f29a1 after naming focused checks for exact revision identity, native permissions, pre-save rejection and subscriber safety.

## Implementation

- Daymark `dc3c1a168a66a12f3156ac54a6f0efe4b1cf6053` shares its turn loop, packet, compiler, admission, review, verification, receipts and React controls through `sdk/`. It keeps its native transactions and selection rules.
- Local Seerr `f4289d640119f1d72c6e684c6177b444cfd35b91` uses the packed `@keir/authoring` 0.1.0-pilot.2, TypeORM SQLite and two creation decisions. Setup explicitly disables the policy until activation. The three request dialogs omit the automatic approval promise while the pilot is enabled. The movie dialog uses the returned status.
- At cutoff 6 the five results were blocked, pending, approved, pending and over quota. At 7 the 6/10 request for two seasons stopped at submission. A sixth example kept the automatic approval veto covered.

## Evidence

- Daymark: build, compiler (31), focused agent/provider/SDK/Studio checks (96), checkpoint and recovery checks (19), and both scripted Studio business-understanding browser cases passed. All six SQLite SDK checks passed after the selection fix.
- The first combined run had 68 passes, one failure and one skip. The added-example withdrawal test saw one provider call instead of two. It passed on focused and concurrent reruns. The full serial rerun of mini-app preparation, examples, host semantics and Studio confirmation passed 69 with only JVM inventory skipped. That case passed separately with the pinned 0.5.1 release JAR. Added failure diagnostics without changing the assertions.
- Seerr: both type checks and all 11 API, adapter, store and native checks passed. After the selection fix, all 48 installed files matched the build. Setup on a fresh database and the four affected integration and store checks passed. Missing, damaged and stale selections stopped creation before any save or subscriber dispatch. Explicit disable restored native approval.
- Chromium confirmed, checked, approved and activated both versions through the installed Studio, administrator route and SQLite. The final harness enabled CSRF and OpenAPI request validation. It timed out once and passed after adding an initial response assertion and bounding page waits. Neither intermittent failure has a confirmed cause. The test substitutes navigation, layout and the user hook. The pilot uses scripted replies, real compilation and execution, and single-process SQLite. No live deployment, paid provider calls or upstream submission.

## Result review

Agent technical review: Independent combined review returned GO conditional on a clean four-file rerun. It identified the missing-selection problem and requested stronger evidence for the intermittent Daymark failure. Both conditions are satisfied.

Reviewed revision: Daymark tree `144e49467e30883e32f8f7c26628dfa03647d8ff` and local Seerr tree `9b2b17591cc0646c2ef4403db640eab2e6ab59a8`. The only subsequent Seerr change strengthened the browser harness as described above.

Verification adequacy: The reviewer checked the fixes and assessed the reported evidence. The full rerun and separate JVM check covered all 70 cases. Native checks distinguish explicit disable from missing selection data and deletion of the latest checkpoint. The local pilot meets the roadmap scope. Production hosting and live-provider qualification remain outside it.
