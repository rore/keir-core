# Replace Demo authoring with the Keir skill

**Delivery plan for the manager.** Apply the [Keir authoring design](keir-authoring-design.md) to the complete Demo. The manager owns sequencing, assignments, integration and acceptance on the [Core roadmap](../../roadmap/scope.md). These are exit criteria. Track actual progress and blockers only in the existing roadmap and Work Records.

**Authoring MUST NOT bind to a specific capability set.** This includes the Demo integration. The Demo publishes a scoped contract and implements native operations. Its domain knowledge reaches authoring only through that contract. Every new conversation, proposal, check, repair, revision and view uses the same Keir distribution as any other host. Stop adding specific authoring features now. No interim fixes for a particular request, including new shortcuts in a supposedly generic component.

## Scope and removal plan

Rewrite the Demo experience from the entry points through discovery, conversation, review, simulation, activation, revision and recovery, across Personal and Team. Preserve native application behavior, durable data, existing approvals and the underlying security and execution guarantees. Use real native operations behind the contract. Reuse tested code where it already meets that boundary.

The current shared path in `src/team-authoring-turns.mjs` supplies alternative instructions to `src/keir-authoring-agent.mjs` and truncates the guide at a heading. `src/shared-completion-authoring.mjs` supplies extensive instructions, specialized proposal shapes, checks and repairs. The inventory integration also needs inspection for embedded authoring advice. Prior successes establish useful native evidence. They do not satisfy the [independence requirement](keir-authoring-design.md#8-required-proof-of-independence).

| Existing area in Demo | Destination and removal condition |
| --- | --- |
| `src/keir-authoring-agent.mjs`, `src/authoring-agent.mjs`, provider and context code | Extract one Keir-owned method and shared loop. Keep provider transports, privacy controls and accounting behind tested interfaces. Remove competing instruction builders. |
| `src/shared-completion-authoring.mjs`, `src/team-business-offer.mjs`, `src/team-offer-binding.mjs` | Replace all new issuance with discovery, generic preparation and compiler feedback. Delete specialized prompt fragments, offer variants, witness generators and repair branches. Isolate necessary historical decoding. |
| `src/extension-catalog.mjs` and native services | Publish actual grants, types, lifecycle facts, limits and observations through the same contract. Keep permissions, transactions, pinning, protected keys and effect settlement in the host. No agent code in the publisher. |
| `src/team-business-proof.mjs`, `src/team-sequence-proof.mjs`, `src/shared-task-bundle.mjs` | Separate native action and observation code from historical proof readers. Use general evidence over declared operations for all new authoring. Retain prior proof formats and their original verification rules. |
| `src/authoring-service.mjs`, `src/team-authoring-turns.mjs` | Reuse durable conversations, receipts, stale-write guards and reservations. Route every new discussion and revision through the same agent. Pending legacy offers keep their original protocol or decline safely with readback. |
| `src/web/Studio.tsx`, `src/web/SharedCompletionStudio.tsx`, `src/web/Customizations.tsx` | Replace divergent authoring screens with one Studio rendering the agreement, proposal, changes, evidence and lifecycle from the contract. Keep authorized navigation to the native application. |

Before deleting any path, map its user-visible obligations to replacement tests. Preserve historical data and tests that establish those guarantees. The old path may read historical evidence and settle pinned work. It must never serve as a fallback generator. No permanent pair of authoring products.

## Sequence and acceptance

Assign one owner to each useful outcome. Begin with the first working slice. Avoid a framework-only phase or separate redesigns for each host.

| Milestone | Owner and deliverable | Exit evidence |
| --- | --- | --- |
| 1. A useful conversation | Core authoring owner: local skill packet, executable discovery boundary and integration into the real Demo composer. Inventory old obligations while connecting the path. | Same skill bytes answer feasibility questions with disjoint catalogs, preserve exclusions and ask only about material choices. A missing grant changes the answer. A discussion creates no offer. No legacy prompt fallback. |
| 2. One complete mini-app | Authoring owner: generic preparation, program construction, independent cases, review and bounded repair. Demo integration owner supplies the native contract and lifecycle. | Fresh request through ordinary Studio to a real native outcome, near miss, revision and reopen. A typed argument failure is actionable. No new native capability needed to pass. |
| 3. Prove independence before expanding | Independent reviewer with the JVM integration owner: freeze the distribution and Studio, run the disjoint host and change the catalog after freeze. | All [independence controls](keir-authoring-design.md#8-required-proof-of-independence) pass. Include an unfamiliar request, material revision and broken-dependency control. Reject any host-specific solution hidden in the adapter, checks or prompts. |
| 4. Replace every entry point | Demo integration owner with design review: all scopes, new and saved work, multiple events, revision, history, recovery and conflicts. | Map old obligations to passing checks. Exercise real decisions at 390px and 1440px. Demonstrate rollback and pinned settlement on isolated copies. No new authoring uses legacy code. |
| 5. Remove the old path and deliver | Manager integrates the reviewed distribution and Demo with updated host and customer guides and independent acceptance. | Verify a clean consumer can load the pinned packet. Inspect the running agent inputs and remaining code. Verify a clean cloud build with fresh data, and preserved work and receipts on databases recorded from earlier builds. A user's local preview is upgraded separately. Record evidence and remaining limits. |

**First assignment:** demonstrate a single conversation in the actual composer that asks what is possible. Switch the authorized catalog behind the same interface in an isolated test. Show a supported answer, a precise gap when the capability is absent, and a question that leaves the scope open. Show the unchanged skill identity, actual discovery results and absence of proposal or business writes. This is an offline integration milestone. Do not start with a new syntax, provider benchmark or release.

## Migration and recovery

Use isolated data and the verified current main of each repository. Keep the current application usable until the replacement meets its gates. Never run two agents or two write paths for one Send. A cutover selects the implementation for new work independently of historical readers. No automatic conversion, recompilation, reapproval or reassignment of saved versions.

Rehearse failure before and after each durable boundary: timed-out Send, lost Confirm result, failed check, access loss, changed selection, interrupted activation and rollback. Reopen the original identities without replay. Preserve unresolved spend holds, old approvals, stopped and revoked versions, unsent input and active work. Prove the recovery build can disable new issuance, read both generations, reject stale/pending writes and settle already admitted work exactly once. A restore that loses subsequent user work is insufficient.

## Verification and stops

Use the [development loop](workflow/current-process.md). Target about two seconds for typical focused feedback, five seconds warm and one minute for affected integration where practical. Use local deterministic checks while editing. Exercise affected integration once per completed behavior. Reuse valid evidence for unchanged components. Full CI and configured-provider qualification belong to a combined candidate with a deployment intention and the required authorization. Do not repeat consumed requests.

Before seeing model output, an independent reviewer fixes the business expectations and acceptance cases. Include exploration, direct requests, partial support, ambiguity, an unfamiliar combination, a material revision, unauthorized access and lost-response recovery. Keep the controls hidden from the agent. No selected hooks, sample programs, seeded policies, solution hints or host-specific prompt edits. Scripted replies test mechanics; authorized fresh requests establish live model behavior. Any change to what the AI reads or fills in, such as instructions, tool format or host facts, needs a small live check before it is approved. Use separate development requests for that check, never the acceptance cases.

Record intended outcome, first response, first-pass and repaired result, unchanged expectations, native execution, calls, elapsed time, spend and stop reason. Count all attempts, including clarifications and failures. A correct refusal can pass a feasibility case; it cannot pass a supported build case. Report small samples as counts. Stop delivery on domain coupling, silent narrowing, unauthorized work, changed expectations, false evidence, data loss or failure of a required journey. Resolve a missing capability separately from the authoring rewrite.
