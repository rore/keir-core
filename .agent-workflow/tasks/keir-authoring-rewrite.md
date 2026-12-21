# Keir authoring rewrite

<!-- agent-workflow:start -->
**Outcome:** Replace new Demo authoring across Personal and Team with the same capability-independent Keir authoring distribution used by any host.

**Target:** Keir Core authoring distribution and Daymark Studio; initial bases Core `835e243` and Demo `dbab3f6`.

**Scope:** Follow the architect's five-stage replacement plan from conversation through full cutover and delivery.

**Constraints:** Preserve native authority, saved data, receipts, approval and execution guarantees. Discover host semantics only from the authorized contract. No legacy generator fallback, per-capability shortcuts, or replay. Keep initial work offline.

**Completion criteria:** The unchanged authoring stack works with an unfamiliar disjoint catalog, follows catalog and grant changes, and handles an empty catalog. All Demo authoring entry points migrate with historical readback and pinned settlement preserved. Independent native, browser and recovery evidence passes; accepted changes land on remote main and the designated build is verified.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Replace new Demo authoring across Personal and Team with the same capability-independent Keir authoring distribution used by any host.","scope":"Follow the architect's five-stage replacement plan from conversation through full cutover and delivery.","constraints":"Preserve native authority, saved data, receipts, approval and execution guarantees. Discover host semantics only from the authorized contract. No legacy generator fallback, per-capability shortcuts, or replay. Keep initial work offline.","completion_criteria":"The unchanged authoring stack works with an unfamiliar disjoint catalog, follows catalog and grant changes, and handles an empty catalog. All Demo authoring entry points migrate with historical readback and pinned settlement preserved. Independent native, browser and recovery evidence passes; accepted changes land on remote main and the designated build is verified."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:daymark-composed-business-capabilities"}],"pull_requests":[]}

**Risk:** High

**Complexity:** Large

**Reason:** The full rewrite spans repositories and changes which code prepares proposals against saved work and user authority.

**Discovery:** The current composer reaches Shared Studio, whose scoped turn service loads alternate host instructions and binds Daymark-specific tools, checks and repair behavior. The [design](../../docs/internal/keir-authoring-design.md) and [replacement plan](../../docs/internal/demo-authoring-rewrite.md) define the new boundary.

**Material assumptions:** The first slice can reuse composer, authenticated entry point and turn accounting. If it needs legacy authoring instructions or tools to answer a question, narrow the seam before implementing. Full cutover needs equivalent saved-state and replay-fence evidence.

**Plan:** First, make an isolated real-composer feasibility conversation use a single Core-owned skill and runtime catalog discovery. Next, prepare and check one complete mini-app. Prove independence on a frozen stack before expanding to every entry point. Remove legacy generation only after compatibility, native outcomes, browser and recovery checks. Integrate and verify delivery.

**Verification plan:** Conversation → isolated browser test across disjoint, withdrawn and empty catalogs with identical loaded skill identity and zero proposals or business writes. Production replacement → full contract, native, browser and recovery checks in the architect's plan. Delivery → verify remote main, packaged inputs and the designated running build.

**Plan review:** Agent technical review: [architect's design and staged replacement plan](../../docs/internal/demo-authoring-rewrite.md). Check the first executable boundary now and review the slice result before moving to preparation.

**Approvals:** Approved by user 2026-12-21: "drive the full authoring rewrite according to the architect plan. do occasional checkpoints with the architect to make sure you don't diverge and that this time we're doing the right thing"

**State:** Ready to implement
<!-- agent-workflow:end -->

## Implementation

The first slice is an offline vertical check through the actual composer. It must show a supported answer, a precise gap when support is absent, and a question that leaves scope open. It is not a release or a new live qualification. Pause request-specific enhancements to the old authoring path.
