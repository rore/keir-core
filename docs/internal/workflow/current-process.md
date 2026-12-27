# Current development process

Use Agent Workflow for code, mixed changes and governance work in both Keir repositories. Work directly on `main`; PRs are not required. CI findings remain advisory and Redline remains in shadow mode. Do not add hooks or change remote protection to deliver a task.

## Development loop

**One owner finishes one useful change.** Fix it, check the behavior that could break and take it through authorized integration. Record the result once and stop. No routine handoff for sign-off.

- **Start in development.** Name the acceptance outcome and any intended deployment in the existing task record. Keep routine checkpoints local and batch related ready fixes before pushing. A normal main push runs CI asynchronously under the current triggers. Integration alone does not start paid qualification, packaging, rollout, or independent acceptance.
- **Keep the edit loop local.** Run the smallest relevant test; expand only for a failure, uncovered risk or required check. Use a browser for interactions or layout, the headless service for authoring logic. Do not manually dispatch or wait for full hosted CI to validate an individual edit. Keep working while an existing integration run finishes. Use a paid model only for an authorized question that scripted replies cannot answer.
- **Review once per outcome.** Self-review Routine work. For Elevated and High work, get independent technical review of the plan and the combined result. High also requires human review and approval. Check behavior, changed signatures and callers. Reuse valid evidence and revisit only what changed or became uncertain.
- **Promote a release candidate only when ready to deploy.** The owner can say, “If the required gates pass, we will deploy this exact build now for this user outcome or required live acceptance.” Include all related ready changes, clear known local blockers, and name the question only release qualification can answer. A commit, individual fix, passing focused test, or desire for another model call is not a release reason. An urgent standalone fix can qualify on its own merits. Reuse matching CI and run each required [release check](../../releasing.md#verify-the-daymark-rollout) once for the exact candidate, including independent live acceptance where required. Use the existing record and approvals.

If a candidate fails, return to development and name the blocked user action. A focused regression pass does not restart the release. Before dispatching full CI again, record why the combined build is ready to deploy and how the local evidence covers the remaining user journey. Then reuse matching CI or run the required checks once.

## Risk and review

Redline sets a minimum risk for the complete change. All blue paths allow Routine work, such as adjusting `MoreRow.tsx` and its layout check in `studio-more.spec.mjs`. Use the compact record for Routine/Simple work. Any gray path raises the minimum to Elevated. Keep red checkpoints and stop on boundary violations.

Raise risk to at least Elevated for changes to permissions, scope, approval, submission guards, spending, persistence, contracts, rule comparison facts, evidence meaning or protected behavior and coverage. Apply the workflow's High criteria where required. For example, fixing a selector can be Routine. Changing when Send is enabled or dropping a no-write assertion requires independent review. Weakening a [protected obligation](../../../CONTRIBUTING.md#testing-principles) or materially changing established behavior also needs explicit user approval.

## Applicability

A change wholly within `docs/`, `roadmap/`, `README.md` or `CONTRIBUTING.md` needs no Work Record. This includes design/specification text under `docs/`, as selected by the user. The complete changed-path set must qualify; adding code, tests, configuration, policies, agent instructions or a Work Record keeps the task in scope. Existing behavior approval, privacy and testing obligations still apply. Standalone read-only questions and explanations do not need records.

The applicability paths and matching low-risk zones are configured in `agent-workflow.yaml` and `agent-redline-policy.yaml`. They decide whether a record is needed, not whether a push is authorized. Direct main is the user-authorized delivery policy; remote rules still apply. Neither an exemption nor a green check grants authority to change behavior or bypass protection.

## One record per task

Keep records in core at `.agent-workflow/tasks/<slug>.md`, including demo code tasks. Assign the explicit identity `agent-workflow:<slug>` at task pickup; never derive a shared `main` record. Delegated agents use the same task record. Record exact owning roadmap relationships when applicable, without copying roadmap state into a second backlog.

1. Establish the outcome, scope, constraints, acceptance and baseline before implementation. Classify risk and complexity using fresh Redline evidence. Routine/simple work uses the compact template; other work uses the expanded template.
2. Follow [risk and review](#risk-and-review). Reuse approval covering the exact scope.
3. Implement within scope. Update the record at checkpoints; failed assumptions return affected work to planning.
4. Record the revision, evidence and result review once in the Work Record.
5. Within existing authorization, commit the record with the change and push to main. Flag any roadmap update for the manager. Keep `State` within the skill's allowed values and record delivery in prose. Preserve unpublished work before removing completed task worktrees.

For core, resolve and validate from its checkout:

```text
python scripts/agent-workflow-check.py --repo-root . --resolve-work-record --work-record-ref agent-workflow:<slug>
python scripts/agent-workflow-check.py --repo-root . --slug <slug> --changed-files-z <core-paths.z> --redline-verdict <fresh-core-verdict.json>
```

The reference option is resolver-only; validation uses `--slug`. Collect complete paths from the trusted task base through committed and working changes, including untracked files. Generate a fresh report with `scripts/agent-redline-report.py`, the configured policy and `--flow-mode push`; never reuse stale verdicts. Shared CI already discovers changed task records, so main needs no branch-derived record or workflow modification.

## Demo tasks

Keep app code and tests in demo, with its Work Record in core. No demo workflow installation/config or local record copy is needed. Supply the core checkout and task identity in assignments.

Collect the demo's complete changed paths and diff from its own task base. From demo, run the shared reporter with core's policy:

```text
python <core-checkout>/scripts/agent-redline-report.py --policy <core-checkout>/agent-redline-policy.yaml --changed-files-z <demo-paths.z> --flow-mode push --json-out <fresh-demo-verdict.json>
```

Then run core's resolver/checker from core using the same task identity:

```text
python scripts/agent-workflow-check.py --repo-root . --resolve-work-record --work-record-ref agent-workflow:<slug>
python scripts/agent-workflow-check.py --repo-root . --slug <slug> --changed-files-z <demo-paths.z> --redline-verdict <fresh-demo-verdict.json>
```

Evidence placeholders denote accessible files, not literal arguments. Shared policy does not make unclassified app paths safe; preserve the gray risk floor and raise risk for actual security, persistence or contract effects. Record tests and revisions for each affected repository separately; a core checker pass is not a demo test result. For exempt demo docs, evaluate its complete path set with the same core policy/applicability but omit `--slug` so no task record is selected.
