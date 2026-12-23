# Keir authoring: one skill for an unknown host

**Non-negotiable requirement.** Authoring **MUST NOT depend on any particular host, domain, capability or set of capabilities**. The only source of host-specific knowledge for authoring is the host's published, authorized capability contract and the scoped facts available through it. The user supplies the business goal and choices. Keir supplies the method.

Design for implementation. The interfaces below are proposed. The [current authoring packet](../agents/authoring-companion.md) and [mini-app contract](../specs/mini-app.md) describe what ships today. See the separate [Demo replacement plan](demo-authoring-rewrite.md) for migration work.

### What this forbids

- No built-in domain nouns, entity shapes, event names, operation names, field names, relationships, statuses, roles, timing assumptions, fixed hook combinations or expected number of capabilities. The system must also handle an empty catalog.
- No host-specific authoring prompts, examples in the skill, presets, alternative instruction builders, semantic shortcuts, program templates, repair tables, evidence rules, test generators, presentation components or agent branches. This includes host-specific logic hidden in configuration, provider tool descriptions, adapters, retrieval or training examples supplied by the product.
- No requirement that a host implement a familiar operation or fit an existing workflow to integrate. An existing host can add, remove, rename or restrict capabilities. A different host can expose a disjoint catalog. Both must work without changing authoring code, schemas, prompts, Studio or verification logic. A particular request can become impossible; the assistant must explain that truthfully.
- No outsourcing the solution to the publisher. A host publishes what one operation means and guarantees, how to invoke it and how to observe it. It cannot publish instructions for solving a customer request, a recommended composition, a preselected hook list, a supplied program or an expected answer.

Keir can depend on the language, the discovery protocol, safety rules and the supported runtime profile. A **specific authored program** must bind to exact declared capabilities and model versions. That binding belongs to the program and its evidence. The **authoring system** must remain independent of those choices. Published catalog data is interpreted at runtime, never compiled into product assumptions.

## 1. What a person should experience

Someone asks, “Can this happen automatically later, but only if the situation is still unresolved?” The agent discovers which events can start work, what can be read at that moment and which effects can be verified. If the host can record a time but has no later invocation, a useful answer is:

> I can record when it should happen. This application cannot start an action at that time. Would recording the time alone help, or is automatic action essential?

This turn answers the question. It creates no proposal. The assistant keeps the missing requirement visible until the person accepts a smaller scope or ends the discussion. If another host does publish that trigger, read and effect, the same skill should discover and use them. Never hardcode either answer.

Once the person has made the choices that matter, Studio shows one proposal. It says what starts the behavior, what changes, who is affected, what happens on a near miss and what remains manual. A direct, complete request can reach this proposal in one Send.

The person can correct the plan, **Confirm and check**, inspect the results, **Approve** and **Turn on**. These remain separate decisions. A revision shows the difference from the version in use. A question about a revision leaves both versions alone.

This example belongs in the design and independent tests only. Never ship it as a prompt, preset, capability, program, suggested hook selection or fallback.

## 2. Ownership

The boundary follows [the product decision](decisions/0002-product-proposition-and-evaluation.md). Keir owns the reusable method and tooling. The host integrates the agent and retains control of execution. No model is required to run an approved mini-app.

| Supplier | Deliverable | What varies between customers |
| --- | --- | --- |
| Keir authoring distribution | Skill, language reference, tool contracts, reusable turn logic, source construction and diagnostics, proposal and evidence views, conformance checks | Supported package/profile and provider transport |
| Host integration | Scoped catalog, lifecycle facts, business vocabulary, authorized queries, isolated native operations and observations, durable records, approval and execution services | Actual domain, permissions, limits and guarantees |
| Agent using the skill | Interpretation, alternatives, choice of events and operations, program logic, independent examples and explanation | Business request, conversation and discovered facts |
| Studio | Shared conversation, proposal, differences, evidence and decision controls | Host branding, labels, navigation, native links and available actions |
| Keir compiler and runtimes | Existing program checks, bounded execution, artifact preparation and comparison | Exact supported model and source/artifact identities |

**Boundary test:** remove the host name and replace its catalog. The agent must discover the other host and reason from its declarations. Searching a host identifier, branching on a field name or recognizing a policy to choose a prompt, repair, proof or UI is a design failure. Native code knows how its own operations work. It exposes that knowledge to authoring only through the contract.

## 3. What Keir ships

Extend the existing authoring companion. Publish the skill as a standalone agent-readable entry document with named references plus a machine-readable manifest. The same verified bytes must work in an embedded agent that has no skill loader. No machine-wide installation is required.

1. **Skill entry:** purpose, ordered reasoning procedure in section 5, question and consent rules, evidence standards, stopping conditions and explanation guidance. No application vocabulary or provider-specific tricks.
2. **References:** the matching language, type and expression guide; generic treatment of event time, optional values, relationships, guards, error handling, program budgets, independent scenarios and revisions. Load complete named sections as needed. Never splice by heading, overwrite the core instructions or teach language syntax in a host prompt.
3. **Tool specifications:** closed schemas and result semantics for discovery, preparation, checking and readback. Include fixed error categories and a compatibility declaration. Generate allowed choices from the scoped contract. A provider adapter translates these to its wire format without changing behavior.
4. **Reusable implementation:** provide the common turn loop, argument validation, context limits, source serialization, compiler feedback and review projection in a Keir-maintained authoring component. Ship it separately from runtime execution. Use one implementation across runtime languages. No new model service or mandatory network hop.
5. **Host integration kit:** update the [host guide](../agents/host-integration-assistant.md) and [customer assistant guide](../agents/extension-assistant.md) with adapter requirements, a minimal integration and automated compatibility checks. Keep developer instructions separate from the customer skill.

Pin the skill edition and digest, reference digests, tool protocol, source/model/producer/profile compatibility and required runtime features. Verify them before preparation. A mismatch disables new authoring with an actionable explanation. Reading existing work and running approved versions remain available. Preserve historical packets unchanged. The distribution test must inspect what the running agent actually received.

## 4. What the host supplies

Use the existing [domain capability model](../specs/domain-model.md) and [generic hook contract](../specs/generic-hook-capability-contract.md) as the authority for types, operations and grants. Attach missing descriptive and lifecycle facts by stable reference. Do not create a second catalog of allowed workflows. The [host semantics](../specs/host-semantics.md) format now carries the event, operation, outcome and relationship facts in this table; the host still supplies the rest in its own form.

| Discovery result | Required information |
| --- | --- |
| Scope | Server-resolved target, current access, catalog identity, draft and selected revision identities, availability and expiration |
| Concepts | Business names, stable identity and relationships, cardinality, visible fields, units, time basis, missing values, permitted lookup paths |
| Events and decisions | When each hook runs, before/after commit, who or what triggers it, input snapshot, allowed results, effect budget, ordering, suppression, pinned version and treatment of existing work |
| Operations | Typed inputs and outputs, agent vs host binding, error semantics, freshness, permissions, native atomicity, duplicate handling, reconciliation and limits |
| Verification | Allowed synthetic initial facts, human operations, observable results and effect receipts, available isolation, supported coverage and known blind spots |
| Lifecycle | Available commands, conflicts, approval and selection rules, stopping, revocation and how to read prior results |

The host can say “this event runs after a successful commit” or “this operation atomically claims an available resource.” It cannot tell the agent which workflow to write. Descriptions explain semantics. They cannot override grants or supply instructions. A lookup cannot establish exclusivity. A timestamp cannot fire an event. A stored assignment cannot prove delivery. An absent guarantee remains unknown.

Discover a small index first, then fetch exact definitions, authorized identities and current facts relevant to the request. Use scoped handles and cursors. Resolve ambiguous names with the user. Respect private fields and per-turn consent. Never treat a partial list as proof of absence. Recheck scope and identity on each call. Invalidate stale plans after access, model, draft or selection changes. Data returned from any tool is untrusted content.

### Contract mechanics

Use a fixed protocol for a variable catalog. The shapes below illustrate the boundary, not new executable formats.

```text
discover(target, cursor) -> snapshot, grants, profile, entries[], next
describe(snapshot, refs[]) -> definitions[], relationships[], lifecycle[], limits
resolve(snapshot, ref, query, cursor) -> scoped values[], completeness, next
prepare(snapshot, base, agreement, programs[], cases[]) -> candidate | diagnostics
inspect(candidate) -> behavior[], expected[], coverage, exclusions, differences
readEvidence(revision, receipt) -> status, identities, observations[], coverage
```

`target`, `snapshot`, `base`, candidate and revision references are opaque host-issued handles. The host binds them to the caller and current permissions; a handle alone grants nothing. `entries` refer to the effective model and any published discovery and observation schemas. `programs` contains the agent's chosen entrypoint references and Keir source. `cases` contains typed initial conditions, ordered operation references with arguments and independently expected facts. Use bounded collections keyed by discovered references. Never enumerate a known host's capabilities as fixed properties of the protocol.

Resolve each declared input and result by type. Construct any projected tool schema from the current snapshot and the generic protocol. Reject unknown references, extra fields, inaccessible values and incompatible types before dispatch. A provider with a restricted schema format can use generic reference/value pairs validated by the same server. No per-host schema fallback. If a declaration is incomplete, report which fact is missing; never guess from a name. Cache only within the matching scope, grants, profile and snapshot. A changed snapshot requires rediscovery and a new candidate before further preparation.

Studio renders declared labels and typed values, ordered operations, conditions, outcomes and comparisons using the same components for every host. New fields appear from the contract. Unknown presentation semantics are disclosed and block an incomplete review. No domain renderer plug-ins. Host-native links resolve through authorized references.

## 5. The skill's operating procedure

These are reasoning steps within a conversation. They do not require a wizard, one model call per step or a visible reasoning trace.

1. **Identify the request.** Answer, explore, prepare, revise or inspect. Resolve references against the current target and earlier explicit choices. A feasibility question gets an answer. A material ambiguity gets one useful question. Handle indirect requests in context; avoid keyword routing. No preparation while a material choice is unresolved.
2. **Describe the business behavior.** Identify actors, objects, persistent relationships, triggering conditions, intended effects, timing, exceptions and outcomes that must stay unchanged. Separate what the person asked for from possible implementations.
3. **Check feasibility.** For each required outcome, find a permitted event or decision, available facts, operations and evidence. Check whether each read is available at the right moment, each effect fits its grant, and identities can be carried across events. Consider alternatives using different operations. Classify each outcome as supported, needs a choice, unsupported or unverifiable. Explain consequential differences and get explicit agreement before reducing scope.
4. **Fix the expectations.** From the agreed behavior, author independent initial facts, actions, outcomes and invariants. Include a match, a close miss, meaningful failures and an ordered case for a cross-event dependency. Preserve the identity of the same object through the case. Expectations must be explicit before any observation. Tests of necessity should vary one decisive fact while holding other facts constant.
5. **Compose.** Choose the smallest set of declared hooks that implements the behavior. Author conditions, reads, operations, arguments, result mapping and permitted failure paths. Associate each with the outcome it serves. Multiple programs coordinate through real host state and receipts. Do not invent ordering, transactions or retries. If the selected plan cannot work, explain why and return to the unresolved choice.
6. **Prepare.** Ask the host to validate the selected contract, compile, check coverage and render the exact candidate. Repair only a diagnosed mechanical problem within the existing budget. Compare the structured program description with every agreed outcome. Surface missing or changed behavior before offering confirmation.
7. **Explain and verify.** Show the proposal, independent expectations, unresolved limits and scope. After human confirmation, explain actual observations and remaining uncertainty. Never translate a syntactically valid program into a claim that native behavior passed.
8. **Revise.** Load the exact saved version and its cases. Identify the requested change and affected outcomes. Preserve unaffected logic, facts, order and expectations. New requirements can change expectations explicitly, with the difference shown before confirmation. A failed repair cannot change the goal.

Maintain a compact, user-visible agreement alongside the transcript: requested outcomes, accepted exclusions, open choices, references to the relevant turns and base revision. Bind it to the target and conversation version. It is editable discussion state, never evidence or approval. If context is truncated, recover these facts from the host. Ask if a material fact is missing. Never turn a model summary into consent.

## 6. The agent and tool boundary

The operation names below describe responsibilities. Reuse existing calls where they meet the contract. The server owns permitted transitions and validates every result.

| Phase | Agent access | Result and boundary |
| --- | --- | --- |
| Discuss / inspect | Discover catalog, resolve references, read authorized state, answer or ask | No candidate generation for a question. No write to business data, saved draft or selection. Ordinary transcript and spend accounting still apply. |
| Prepare / revise | Submit agreed scope, base identity, chosen programs and independent cases for preparation | Ephemeral candidate or bounded diagnostics. No native mutation, saved check or activation. Reject unresolved reductions in scope. |
| Repair | Correct the failed part of the same candidate | Keep unaffected programs, case identities, order, facts, expected outcomes and base fixed. Reject stale or unrelated changes. |
| Review | Read the exact proposal and prior evidence | Display-only. The agent has no Confirm, approval, activation, Stop, revoke or live operation tool. |
| Confirm and check | Human action through authenticated host UI | Verify run, version, target and offer digest. Save and check the exact candidate in isolation. Return the durable receipt, even for a failed check. |
| Approve / Turn on | Separate human actions through the host | Bind approval to exact revision and evidence. Recheck access, conflicts, approval and selection generation at activation. Never silently displace another policy. |

Keep one composer. In a discussion with unresolved scope, offer a contextual **Prepare proposal** action after answering. A direct request to prepare an unambiguous rule can proceed in the same turn. Use the existing turn machinery to distinguish these paths. No extra paid classifier by default. Scope reduction requires a recorded user choice; a proposed alternative or question alone cannot supply it.

### From the agent's program to executable bytes

The agent chooses the logic. Keir tooling constructs well-formed source using the pinned model. Reuse the existing `let`, `call`, guard, binding, error and return constructs. A structured editing form and full source must compile to the same language rules. Avoid a parallel business DSL.

- Present only the selected operation's agent-bound parameters. Resolve model and producer pins from trusted context. Keep original keys, identities, deadlines and credentials out of authored data.
- For an unambiguous literal, derive its encoding from the declared slot. Distinguish primitive strings, enums, nominal IDs, timestamps and numbers. Validate IDs through authorized discovery. Never guess the meaning of an ambiguous string or coerce a foreign ID.
- Provide generic expression construction for references, comparisons, presence, grouping and elapsed time using the existing language. For example, adding an elapsed duration to a timestamp produces a timestamp. A scheduled invocation still needs a declared trigger. Validate expressions and bounds with the real compiler.
- Keep full source available for other supported expressions. Reject unsupported constructs explicitly. Never silently rewrite supplied source, insert policy logic, select hooks for the agent or change an expectation to make a proposal pass.
- Compile each used hook with its real grants and selected model. Capture an exact offer identity covering the agreed scope, target and base, source, artifacts, contract pins, cases and review projection. A digest binds bytes; the host still checks authority and provenance.

### Failures and recovery

Return a safe diagnostic containing phase, code, program and field location, declared parameter and expected type when known, permitted correction and whether anything was saved. Preserve first and final rejection categories against the run and dispatch. Keep raw model output, headers, sensitive values and credentials out of diagnostics. Distinguish invalid programs, unsupported requirements, insufficient evidence, provider failure and unknown commit.

Each Send allows at most two provider requests, including any correction. Enforce the limit before reserving funds or dispatching. Keep the same journal, cost limit, deadline and cancellation across both requests. Stop and recovery never renew this allowance.

Use deterministic validation first. The second request may correct a diagnosed mechanical error, append missing examples or replace conflicting saved examples. Choose only one. Keep everything outside the diagnosis unchanged. A failed example alone cannot identify a faulty program. Expected results stay fixed except when every failure is a known mismatch in an unchanged example from the saved version. Only those examples may be replaced, in place under the same IDs. Show every saved example that the revision changes or drops.

Stop on ambiguity, exhausted budget, uncertain delivery or repeated failure. Preserve the discussion and explain what is still possible. A compiler error is the product's problem; do not tell the person to rephrase unchanged requirements.

Use the original operation identity for recovery. On interruption, reload the durable receipt or show what remains unknown. Never replay a paid turn, Confirm or native effect on reload. Preserve unresolved holds and committed work. A stale response cannot overwrite a newer discussion, target or session.

## 7. Proof and Studio

The derived review and the check that examples cover it are specified in [Show people what a customization really does](../../roadmap/features/checked-authoring-review.md) and [Describe a program](../specs/host-semantics.md#describe-a-program).

Derive the review from the compiled program, exact host contract and saved cases. Let the agent explain it, with links back to the structured facts. Every used event, condition, recipient, effect, timing rule, exception, no-op and relevant failure must be reviewable. If a complete account cannot be produced, block eligibility. Keep raw diagnostics in details.

Use the host's existing isolated services to apply synthetic operations, capture native outcomes and expose receipts. The host implements primitive operations and observations once. Keir compares fixed expectations. A request for a new combination must not require adding a checker that recognizes that combination. Retain the underlying authorization, consistency, effect and negative controls.

- Use the existing [bundle and ordered comparison](../specs/mini-app.md). Keep model, artifact, bundle, case, revision, run, receipt and approval identities distinct. Derive execution steps from declared host lifecycle facts. Never derive expected outcomes from them or from observed execution.
- Per-hook checks cannot establish a cross-event dependency. Show the coverage actually achieved. If an essential outcome remains unverified, keep it ineligible. Where appropriate, break one dependency in an independent control and require the fixed expectation to fail.
- Show expected and observed separately. Distinguish proposed, saved unchecked, failed, inconclusive, checked, eligible, approved, active, stopped and revoked. Unknown is never success. Show native activity separately from simulation.
- Keep one chronological conversation, a compact agreement, a readable proposal and adjacent current/proposed versions. Keep the composer, decisions, keyboard focus, unsent text and navigation usable at desktop and phone widths. Reopen historical proposals against their own receipts across pages. Disclose any omitted details and provide access to the saved evidence.

## 8. Required proof of independence

Treat capability independence as a release requirement for the skill, agent, authoring tools and Studio. Passing on two familiar hosts alone is insufficient.

**Architect review:** At each existing design or result review, ask: *If the host replaced its entire catalog tomorrow, what would we have to edit?* Trace one decision from the user's goal through discovery, composition, checking and display. Identify where each domain fact came from. Inspect the actual inputs and code paths, including publisher metadata and generated tool definitions. A new native operation may need implementation and a declaration. If it also needs an authoring change because of its identity, business meaning or combination with other operations, issue **HOLD**. Give the manager the exact dependency, the smallest general correction and the test that would disprove the coupling. A passing demonstration cannot override this finding.

1. Freeze the package, skill, references, provider adapter, protocol, renderer and generic verifier. Record their digests. Inspect the loaded instructions, tool descriptions and projected schemas. Every domain fact must trace to the scoped contract or user input. Check for domain branches in the host integration too.
2. After the freeze, an independent reviewer chooses an unfamiliar catalog and business request. Supply only the contract and real operations, without selected hooks, candidate source, test expectations, demonstrations or workflow hints. Use the same entry point from a blank conversation. Hold acceptance expectations outside the agent.
3. Change identifiers, reorder declarations, add irrelevant alternatives and add a previously unseen operation expressible under the same protocol. Verify the reasoning and resulting effects follow the declared meaning. A new native implementation can be supplied behind its declaration; the authoring stack must remain byte-identical.
4. Withdraw an essential grant, remove a guarantee, and supply an empty catalog in separate controls. Require accurate limits and no fabricated action. Change permissions mid-discussion: stale candidates cannot commit. Restore support through the contract and demonstrate that the same build can now propose the behavior.
5. Exercise real native behavior, a near miss, a material revision and a deliberately broken dependency with fixed expectations. Inspect what the person sees, what changed and what stayed unchanged. Report compiler success, independent checks and native guarantees separately.
6. Compare package identities and review the host diff. Only declarations, native implementations, data and independent test inputs may differ. Any new host-specific authoring behavior fails acceptance even if the resulting mini-app works.

Keep a fast offline contract suite for these variations. It tests the host boundary, serialization, scope, UI and evidence. Separately verify real language understanding on unfamiliar requests under an authorized budget. Neither a fixture nor a single live success establishes general reliability.

If a case fails, identify the missing native guarantee, incomplete declaration, generic reasoning or tooling defect, verification gap or presentation error. Fix the owning layer. A genuinely missing host capability is a separate product decision. **Never add a capability-specific authoring path to pass a case.**
