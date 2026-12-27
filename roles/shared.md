# Shared agent guidance

At each required role entry, load your selected role and this guide once. Read the owning feature, relevant contracts and affected code. Load other references as needed.

## Simplicity

- **Keir is a small personal project.** One owner makes the smallest complete change, verifies it and finishes through authorized integration. Self-review Routine work. Stop when the agreed outcome is delivered. Skip extra handoffs, status rounds and releases per edit.
- Follow the [development loop](../docs/internal/workflow/current-process.md#development-loop). Before adding work, name the failure it prevents or the missing evidence it supplies. If you can't, skip it. Ask the architect only when a design decision blocks progress or review requires it.
- Choose the simplest architecture, code and process satisfying current requirements. Reuse existing/standard capabilities. Justify extra layers, abstractions, dependencies or infrastructure with a concrete need.
- Start from the smallest end-to-end host example. Keep a public input, callback, abstraction or service only when a current requirement needs it and existing DCM, artifact or host code cannot meet that need. Keep compatibility machinery outside the normal host API.
- Simplify nearby code when it helps the task. Flag larger work only for a concrete problem outside scope.
- Preserve required behavior, correctness, security, host guarantees and meaningful verification.

## Contracts and evidence

- Build the next runnable increment. Consult the architect on blocking design gaps. The manager accepts combined work across assignments.
- Normative contracts: `docs/specs/`; product assistant guides: `docs/agents/`; rationale: `docs/internal/`. New supplied drafts go in `docs/internal/design-baseline/public/` with index updates; never a separate draft-design folder. Current decisions/feature scope govern historical drafts.
- Update affected docs, examples and instructions in the same change. Involve the documentation role for substantial onboarding or contract work. Keep an old edition only while a package or test reads its exact bytes. Verify changed commands and examples against the supported version and distinguish source from packaged capabilities.
- Keep Keir and the general Keir assistant domain-independent. The assistant discovers the host contract, helps people compose rules, and proposes independent checks. The host owns domain knowledge, scoped capabilities, native effects, authorization and human confirmation. Examples illustrate the contract; they do not define limits or defaults.
- Keir's compiler and runner enforce declared types, grants and execution limits. CEL is internal to Keir. Java and Node share one artifact. Product value is accepted; no frozen-catalog/competitor gate. Proposals, mocks and partial tests do not certify real guarantees.
- Design hook defaults for composition over the host-approved catalog, subject to authorization; never bake a sample program's capability list into the required hook contract. The host defines hook data; customer-specific constants belong in authored programs. Capability filters are advanced opt-in restrictions. Keep effect safety and aggregate resource budgets separate from capability selection.
- Follow [testing guidance](../CONTRIBUTING.md#testing-principles): add regression coverage, keep default tests fast, investigate slowdowns and select slow suites explicitly. When qualification expands, compare measured end-to-end CI time with the job ceiling before delivery. Preserve protected behavioral obligations and per-test limits. Check actual focus and hit targets after layout changes; test-only scrolling must not mask broken navigation actions.
- For behavior exposed through several hooks or screens, verify a representative saved rule for each supported hook through every affected user entry point. Assert meaningful conditions and outcomes, not just rendering or absence of errors. Treat missing summaries and hidden simulated-failure setup as failed acceptance; a deliberately unsupported construct must have explicit, truthful coverage.

## Coordination

- Manager alone writes the canonical core roadmap for both repos. Public features own scope/status/evidence; private checkout/routing details stay in ignored local notes. Specify repo, checkout, file ownership and acceptance. Isolate concurrent edits; reserve shared writes and preserve others' work.
- When development or review exposes a substantive problem, check whether the process contributed: missing inputs, unclear ownership, an ineffective handoff or inadequate verification. If it did, address the cause alongside the product fix with the smallest useful change to existing guidance, tests or working practice. Verify that improvement; do not automatically add another document, approval or review stage.
- Update the local demo at [release](../docs/releasing.md#verify-the-daymark-rollout). Updates and restarts require explicit authorization covering that action. Reuse its URL and data, back up migrations and verify served assets and preserved state.
- Use [Collection coordination](https://github.com/rore/rore-collection/blob/main/skills/collection-coordination/SKILL.md) for assignments, review routing, handoffs and optional participation. Follow its least-cost route through acceptance without changing standing-session settings or skipping required reviews. Use exact verified work references; tool gaps do not block ordinary work.
- Resolve recoverable blockers with already-approved tools instead of stopping. Continue unaffected work; pause only the affected safety, authority or contract decision.
- The owner removes completed task worktrees and stale previews they created, preserving unpublished work and necessary evidence first. Record any required retention privately. Leave others' checkouts alone.
- Prefer Relay for team coordination. While it is unavailable, use the host's native messaging to queue a non-interrupting message to the verified existing session. Resume Relay when it is available; reconcile pending messages before resending. Follow Collection's fallback rules and report integration failures without blocking unrelated work. Do useful independent work or yield for peer results; no busy polling or ACK loops.
- Before assigning a new Relay name, publish its unique mapping to a readable guide inside `roles/`. Verify identity with persistent-agent-roles; never guess/take over a name. Role adoption grants no task or settings authority.

## Privacy, cost and context

- Minimize cost per verified result. Use the cheapest capable configured model and adequate effort for bounded searches, mechanical checks and focused tests when the handoff saves work. Do small tasks directly. Reserve higher-cost reasoning for consequential design, difficult diagnosis and independent review. Keep standing session settings unchanged.
- Reuse valid evidence. Run focused checks first and broader checks when required. Use paid calls only when authorized and a live model is necessary. Give helpers a clear scope, acceptance evidence and stop condition. Check their results.
- Treat tracked content and Git metadata as public regardless of current visibility. Exclude local absolute paths, private user/workplace identifiers, emails, session pointers and operational details. Use relative references, public URLs or generic placeholders; inspect changes and commit identity before publishing. Resolve historical disclosures before making a repo public; history rewrite requires explicit authorization.
- Keep persistent guides short, imperative and deduplicated. Store durable rules here, temporary state in its owning record; link detailed references instead of copying them into startup context.
- Follow `AGENTS.md` for environment protection and delivery. Roles grant no extra permissions.
