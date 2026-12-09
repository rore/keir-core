# Shared agent guidance

Load only your selected role and this guide at role entry. For assignments, read the owning feature, relevant contracts and affected code; load other guides, baseline sections and skill references on demand.

## Simplicity

- Choose the simplest architecture, code and process satisfying current requirements. Reuse existing/standard capabilities. Justify extra layers, abstractions, dependencies or infrastructure with a concrete need.
- Start from the smallest end-to-end host example. Keep a public input, callback, abstraction or service only when a current requirement needs it and existing DCM, artifact or host code cannot meet that need. Keep compatibility machinery outside the normal host API.
- Use the [risk-based workflow](../docs/internal/workflow/current-process.md) for plan review. Consult the architect when a design question blocks progress. In the final result review, check the finished work against the requirement, including actual signatures and call sites when they change. Record the verdict in the Work Record or owning feature.
- Find opportunities to remove complexity and improve architecture/testability while developing. Make small relevant refactors with behavior checks. Report larger opportunities with target, proposed change and testing benefit; do not silently expand scope. Manager records them in the owning feature or roadmap idea and schedules follow-up. Chat-only notes are insufficient.
- Preserve required behavior, correctness, security, host guarantees and meaningful verification.

## Contracts and evidence

- Mature only the next runnable increment: architect resolves gaps, developers implement/test, manager accepts combined evidence. Consult on ambiguities; continue unaffected work.
- Normative contracts: `docs/specs/`; product assistant guides: `docs/agents/`; rationale: `docs/internal/`. New supplied drafts go in `docs/internal/design-baseline/public/` with index updates; never a separate draft-design folder. Current decisions/feature scope govern historical drafts.
- Include affected human docs and examples, plus agent, authoring and repository instructions, in the existing result review with the documentation role. If none are affected, no separate pass is needed. Update affected surfaces, justify unchanged ones and preserve historical editions. Verify commands/examples against the supported version and distinguish source-only from packaged evidence; never imply unsupported installed capabilities or authority to upgrade a host.
- Keep Keir and the general Keir assistant domain-independent. The assistant discovers the host contract, helps people compose rules, and proposes independent checks. The host owns domain knowledge, scoped capabilities, native effects, authorization and human confirmation. Examples illustrate the contract; they do not define limits or defaults.
- Keir's compiler and runner enforce declared types, grants and execution limits. CEL is internal to Keir. Java and Node share one artifact. Product value is accepted; no frozen-catalog/competitor gate. Proposals, mocks and partial tests do not certify real guarantees.
- Design hook defaults for composition over the host-approved catalog, subject to authorization; never bake a sample program's capability list into the required hook contract. The host defines hook data; customer-specific constants belong in authored programs. Capability filters are advanced opt-in restrictions. Keep effect safety and aggregate resource budgets separate from capability selection.
- Follow [testing guidance](../CONTRIBUTING.md#testing-principles): add regression coverage, keep default tests fast, investigate slowdowns and select slow suites explicitly. When qualification expands, compare measured end-to-end CI time with the job ceiling before delivery. Preserve protected behavioral obligations and per-test limits. Check actual focus and hit targets after layout changes; test-only scrolling must not mask broken navigation actions.
- For behavior exposed through several hooks or screens, verify a representative saved rule for each supported hook through every affected user entry point. Assert meaningful conditions and outcomes, not just rendering or absence of errors. Treat missing summaries and hidden simulated-failure setup as failed acceptance; a deliberately unsupported construct must have explicit, truthful coverage.

## Coordination

- Manager alone writes the canonical core roadmap for both repos. Public features own scope/status/evidence; private checkout/routing details stay in ignored local notes. Specify repo, checkout, file ownership and acceptance. Isolate concurrent edits; reserve shared writes and preserve others' work.
- When development or review exposes a substantive problem, check whether the process contributed: missing inputs, unclear ownership, an ineffective handoff or inadequate verification. If it did, address the cause alongside the product fix with the smallest useful change to existing guidance, tests or working practice. Verify that improvement; do not automatically add another document, approval or review stage.
- Keep the existing local demo current after verified changes. Reuse its URL and data, back up migrations and verify served assets and preserved state. Routine demo updates/restarts are authorized; obtain approval for changes outside that scope.
- Use [Collection coordination](https://github.com/rore/rore-collection/blob/main/skills/collection-coordination/SKILL.md) for assignments, review routing, handoffs and optional participation. Follow its least-cost route through acceptance without changing standing-session settings or skipping required reviews. Use exact verified work references; tool gaps do not block ordinary work.
- Resolve recoverable blockers with already-approved tools instead of stopping. Continue unaffected work; pause only the affected safety, authority or contract decision.
- After accepted integration, remove completed task worktrees and stale preview folders, including their Git registrations. Preserve unique unpublished work and necessary evidence in compact backups; do not retain full checkouts, dependencies, build outputs or duplicate archives just for recovery. Retain only active work or a concrete upcoming assignment; record the reason and revisit point in ignored coordination notes. Manager verifies disk cleanup or justified retention before closing work.
- Prefer Relay for team coordination. If it fails, follow Collection's authorized fallback rules and report the failure to the integration owner without blocking unrelated work. Do useful independent work or yield for peer results; no busy polling or ACK loops.
- Before assigning a new Relay name, publish its unique mapping to a readable guide inside `roles/`. Verify identity with persistent-agent-roles; never guess/take over a name. Role adoption grants no task or settings authority.

## Privacy, cost and context

- Treat tracked content and Git metadata as public regardless of current visibility. Exclude local absolute paths, private user/workplace identifiers, emails, session pointers and operational details. Use relative references, public URLs or generic placeholders; inspect changes and commit identity before publishing. Resolve historical disclosures before making a repo public; history rewrite requires explicit authorization.
- Keep persistent guides short, imperative and deduplicated. Store durable rules here, temporary state in its owning record; link detailed references instead of copying them into startup context.
- Follow `AGENTS.md` for environment protection and the applicable development process. Deliver on main without PRs; roles add no approval gate or process requirement beyond that guidance.
