import { useState, type ReactNode } from "react";
import StudioComposer from "./StudioComposer";
import { DecisionButton, RuleChangeList, RuleSummary, RuleVersionSwitch, type RulePane } from "./rules";
import { ruleChanges, type RuleFacts } from "./rule-changes";
import type { EvaluationView, StudioAction, StudioComparison, StudioSendOptions, StudioSource, StudioState } from "./state";

export { StudioComposer };
export type { StudioAction, StudioComparison, StudioSendOptions, StudioSource, StudioState } from "./state";

function Exact({ value }: { value: unknown }) {
  return <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(value, null, 2)}</pre>;
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const text = (value: unknown): string => value === null || value === undefined ? "none"
  : Array.isArray(value) ? value.length ? value.map(text).join(", ") : "none"
  : record(value) ? Object.entries(value).map(([key, item]) => `${key}: ${text(item)}`).join("; ") || "none" : String(value);

function Facts({ value, view }: { value: unknown; view?: EvaluationView }) {
  if (!record(value)) return <p>{text(value)}</p>;
  return <dl>{Object.entries(value).map(([key, item]) => {
    const section = key === view?.sectionField && view.sections.find(({ id }) => id === item);
    return <div key={key}><dt>{key}</dt><dd>{section ? `${section.label} (${section.id})` : text(item)}</dd></div>;
  })}</dl>;
}

function Examples({ cases, evidence, view }: {
  cases: unknown[]; evidence?: NonNullable<StudioState["draft"]>["evidence"]; view?: EvaluationView;
}) {
  return <section aria-label="Examples"><h4>Examples</h4>
    {cases.map((value, index) => {
      const example = record(value) ? value : {};
      const observed = evidence?.cases[index];
      const rows = list(observed?.rows);
      return <section key={index} aria-label={`Example ${index + 1}`}>
        <h5>Example {index + 1}{typeof example.id === "string" && ` · ${example.id}`}</h5>
        <p>Starting conditions</p><Facts value={example.initial} />
        {list(example.actions).map((item, at) => {
          const action = record(item) ? item : {};
          const expected = list(example.expected).find(row => record(row) && row.step === action.id);
          const seen = rows.find(row => record(row) && row.step === action.id);
          const expectedFacts = record(expected) ? expected.facts : action.facts;
          return <section key={at}>
            <p>Action: <strong>{text(action.operation ?? action.id ?? `Step ${at + 1}`)}</strong></p>
            {action.args !== undefined && <><p>Inputs</p><Facts value={action.args} /></>}
            <p>Expected</p>{expectedFacts === undefined ? <p>Not provided.</p> : <Facts value={expectedFacts} view={view} />}
            <p>Observed</p>{!evidence ? <p>Not checked yet.</p> : record(seen) && seen.state === "KNOWN" && seen.facts !== undefined
              ? <Facts value={seen.facts} view={view} /> : <p>Could not verify this step.</p>}
          </section>;
        })}
        {observed && <details><summary>Exact observed rows and invocations</summary><Exact value={observed} /></details>}
        <details><summary>Exact example values</summary><Exact value={value} /></details>
      </section>;
    })}
  </section>;
}

const baselineLabel = { live: "Live", draft: "Draft", proposal: "Previous proposal" } as const;
const setting = (value: unknown) => value === undefined ? undefined : JSON.stringify(value, (_key, item) =>
  record(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
const grouping = (view: StudioComparison["source"]["view"]) => view?.collection &&
  (view.collection.groupBy === null ? "Fixed sections" : `Field ${setting(view.collection.groupBy)}`);
const ordering = (view: StudioComparison["source"]["view"]) => view?.collection &&
  (view.collection.order.map(({ field, direction, missing }) =>
    `${setting(field)} (${direction === "asc" ? "ascending" : "descending"}, missing ${missing})`).join("\n") || "None");
const limit = (view: StudioComparison["source"]["view"]) =>
  view?.collection ? String(view.collection.limit ?? "Unlimited") : undefined;
const sections = (view: StudioComparison["source"]["view"]) => view &&
  (view.sections.map(({ id, label }) => `${setting(label)} (${setting(id)})`).join("\n") || "None");

function definitionChanges(previous: StudioComparison["source"], source: StudioSource) {
  const keys = new Set([...Object.keys(previous.params ?? {}), ...Object.keys(source.params ?? {})]);
  const settings = Array.from(keys, key => {
    const value = (params: StudioSource["params"]) => params && Object.hasOwn(params, key) ? setting(params[key]) : undefined;
    return { label: key, before: value(previous.params), after: value(source.params) };
  }).filter(({ before, after }) => before !== after);
  const presentation = [
    { label: "Section order", value: sections, changed: setting(previous.view?.sections) !== setting(source.view?.sections) },
    { label: "Group by", value: grouping, changed: previous.view?.collection?.groupBy !== source.view?.collection?.groupBy },
    { label: "Sort order", value: ordering, changed: setting(previous.view?.collection?.order) !== setting(source.view?.collection?.order) },
    { label: "Limit", value: limit, changed: previous.view?.collection?.limit !== source.view?.collection?.limit },
  ].filter(({ changed }) => changed).map(({ label, value }) => ({ label, before: value(previous.view), after: value(source.view) }));
  return { settings, presentation };
}

function DefinitionChanges({ changes, oldLabel, newLabel }: {
  changes: ReturnType<typeof definitionChanges>; oldLabel: string; newLabel: string;
}) {
  const groups = [["Settings", changes.settings], ["Presentation", changes.presentation]] as const;
  return <>{groups.map(([name, entries]) => entries.length ? <section key={name} aria-label={name}><h5>{name}</h5>
    {entries.map(({ label, before, after }) => <section key={label}><h6>{label}</h6><dl>
      <dt>{oldLabel}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{before ?? "Not set"}</dd>
      <dt>{newLabel}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{after ?? "Not set"}</dd>
    </dl></section>)}
  </section> : null)}</>;
}

function Source({ source, comparison, evidence, draft = false }: { source: StudioSource; comparison?: StudioComparison;
  evidence?: NonNullable<StudioState["draft"]>["evidence"]; draft?: boolean }) {
  const before = comparison?.source.rules, after = source.review.rules;
  // Compare rule descriptions, not host-specific compiled program storage.
  const programs = (rules: RuleFacts[]) => rules.map(rule => ({ entrypoint: rule.entrypoint, source: JSON.stringify(rule) }));
  const changes = comparison && definitionChanges(comparison.source, source);
  const afterLabel = draft ? "Draft" : "Proposed";
  return <>
    {comparison && before && <RuleChangeList
      changes={ruleChanges({ rules: before, programs: programs(before) }, { rules: after, programs: programs(after) })}
      before={before} after={after} version={comparison.id} inUse={comparison.kind === "live"}
      baselineLabel={baselineLabel[comparison.kind]} afterLabel={afterLabel}
      details={changes && (changes.settings.length || changes.presentation.length)
        ? <DefinitionChanges changes={changes} oldLabel={baselineLabel[comparison.kind]} newLabel={afterLabel} /> : undefined} />}
    <h4>What it does</h4><RuleSummary rules={after} />
    {source.review.dependencies?.map(({ outcome, mode, links }) => <section key={outcome} aria-label={`Outcome ${outcome} dependencies`}>
      {mode === "independent" ? <p>Outcome {outcome}: independent hooks</p> : <ul>{links.map(({ declaration, example }, index) =>
        <li key={index}>{declaration.fact} {declaration.sameObject} {declaration.condition} {declaration.holds} {declaration.otherwise} Example: {example}.</li>)}</ul>}
    </section>)}
    {source.view && <section aria-label="Section order"><h4>Section order</h4>
      <ol>{source.view.sections.map(({ id, label }) => <li key={id}>{label} ({id})</li>)}</ol>
    </section>}
    {source.params && <section aria-label="Resolved settings"><h4>Resolved settings</h4><Exact value={source.params} /></section>}
    {source.view?.collection && <section aria-label="Collection presentation"><h4>Collection presentation</h4>
      <dl>
        <dt>Group by</dt><dd>{grouping(source.view)}</dd>
        <dt>Sort order</dt><dd style={{ whiteSpace: "pre-wrap" }}>{ordering(source.view)}</dd>
        <dt>Limit</dt><dd>{limit(source.view)}</dd>
      </dl>
    </section>}
    {!!source.review.gaps.length && <section aria-label="Not tested by the examples"><h4>Example coverage</h4><ul>
      {source.review.gaps.map((gap, index) => <li key={index}>{gap.rule}: {gap.what}{!gap.checked && " (coverage could not be determined)"}</li>)}
    </ul></section>}
    <h4>Assistant’s interpretation</h4><Facts value={source.agreement} />
    {evidence && <p role="status">{evidence.passed ? "Examples passed" : evidence.status === "CHECK_INCONCLUSIVE" ? "Examples could not be verified" : "Examples failed"} · Evidence {evidence.id}</p>}
    {evidence?.passed && evidence.eligible === false && <p>Approval requires examples that run every hook.</p>}
    <Examples cases={source.cases} evidence={evidence} view={after.length === 1 ? source.view : undefined} />
    {!!source.review.examples?.length && <details><summary>Changed example details</summary><Exact value={source.review.examples} /></details>}
  </>;
}

export function Studio({ state, pending, error, act, title = "Customization Studio", composerLabel = "Message to assistant", hint }: {
  state: StudioState; pending: boolean; error?: string; act: (action: StudioAction, text?: string, options?: StudioSendOptions) => Promise<boolean>;
  title?: string; composerLabel?: string; hint?: ReactNode;
}) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<{ pane: RulePane; decisionKey: string }>();
  const [mode, setMode] = useState<{ label: string; options: StudioSendOptions }>();
  const { proposal, draft, active } = state;
  const proposalKey = proposal && (proposal.id ?? JSON.stringify(proposal.source));
  const decisionKey = JSON.stringify([proposalKey, draft?.revisionId]);
  const sameRevision = !!draft && !!active && draft.revisionId === active.revisionId
    && draft.evidence?.id === active.evidence?.id && draft.approved === active.approved
    && JSON.stringify(draft.source) === JSON.stringify(active.source);
  const versions = { proposal: proposal && "Proposal", live: active ? "Live" : undefined, draft: draft && !sameRevision ? "Draft" : undefined };
  const pane = picked && picked.decisionKey === decisionKey && versions[picked.pane] ? picked.pane
    : proposal ? "proposal" : versions.draft ? "draft" : "live";
  const choose = (pane: RulePane) => setPicked({ pane, decisionKey });
  const edit = (kind: RulePane, id: string) => setMode({ label: `Edit ${versions[kind]}`,
    options: { edit: { kind, id, ...(kind !== "proposal" && proposal?.id && { replaceOfferId: proposal.id }) } } });
  return <section className="read-studio shared-completion-studio" aria-label="Customization Studio">
    <h1>{title}</h1>
    <p>Version {state.version}</p>
    {pending && <p role="status">Working…</p>}
    {error && <p role="alert">{error}</p>}
    {state.selection?.status === "NOT_SET_UP" && <p role="status">No rule has been set up.</p>}
    {state.selection?.status === "OFF" && <p role="status">The rule is off.</p>}
    {state.selection?.status === "BLOCKED" && <p role="status">{state.selection.reason}</p>}
    {state.replay?.status === "INTERRUPTED" && <p role="status">The earlier request was interrupted. It was not sent again.</p>}
    {state.replay?.status === "SAVED_UNCHECKED" && <p role="status">The earlier draft was saved before its check finished.</p>}
    <section aria-label="Conversation">
      {state.messages.map((message, index) => <p key={index}><strong>{message.role}:</strong> {message.text}</p>)}
      {hint}
      <button type="button" disabled={pending} onClick={() => setMode({ label: "Explain only", options: { explainOnly: true } })}>Explain only</button>
      {mode && <p>{mode.label} <button type="button" onClick={() => setMode(undefined)}>Clear choice</button></p>}
      <StudioComposer label={composerLabel} text={text} change={setText} canSend={!pending && !!text.trim()}
        submit={event => {
          event.preventDefault();
          if (!pending && text.trim()) {
            const sent = text;
            void act("send", sent, mode?.options).then(ok => {
              if (ok) { setText(current => current === sent ? "" : current); setMode(current => current === mode ? undefined : current); }
            });
          }
        }} />
    </section>
    <RuleVersionSwitch versions={versions} selected={pane} choose={choose} />
    {pane === "proposal" && proposal && <section aria-label="Current proposal"><h2>Proposed rule</h2><p>Not saved</p>
      <DecisionButton disabled={pending} onClick={() => act("confirm")}>Confirm</DecisionButton>
      {proposal.id && <DecisionButton disabled={pending} onClick={() => edit("proposal", proposal.id!)}>Edit this proposal</DecisionButton>}
      {active && <p>Live revision {active.revisionId} is in use.</p>}
      <Source source={proposal.source} comparison={proposal.comparison} />
    </section>}
    {pane === "draft" && draft && <section aria-label="Saved draft"><h2>Saved draft</h2><p>Revision {draft.revisionId} · {draft.approved ? "Approved" : "Not approved"}</p>
      <DecisionButton disabled={pending || draft.current === false} onClick={() => edit("draft", draft.revisionId)}>Edit this draft</DecisionButton>
      {draft.current === false && <p>The host changed since this draft was prepared. Ask for a new review.</p>}
      <DecisionButton disabled={pending || draft.current === false} onClick={() => act("check")}>Check examples</DecisionButton>{" "}
      <DecisionButton disabled={pending || draft.current === false || !draft.evidence?.passed || draft.evidence.eligible === false || !!draft.approved} onClick={() => act("approve")}>Approve this draft</DecisionButton>{" "}
      <DecisionButton disabled={pending || draft.current === false || !draft.approved} onClick={() => act("activate")}>Activate</DecisionButton>
      <Source source={draft.source} evidence={draft.evidence} draft
        comparison={active && active.revisionId !== draft.revisionId ? { kind: "live", id: active.revisionId,
          source: { rules: active.source.review.rules, params: active.source.params, view: active.source.view } } : undefined} />
    </section>}
    {pane === "live" && active && <section aria-label="Active rule"><h2>Active rule</h2><p>Revision {active.revisionId} · In use now</p>
      <DecisionButton disabled={pending} onClick={() => edit("live", active.revisionId)}>Edit the live version</DecisionButton>
      <DecisionButton disabled={pending} onClick={() => act("disable")}>Disable</DecisionButton>{" "}
      {sameRevision && <DecisionButton disabled={pending || draft.current === false} onClick={() => act("check")}>Check examples</DecisionButton>}
      <Source source={active.source} evidence={active.evidence} />
    </section>}
    {state.selection?.status === "BLOCKED" && <DecisionButton disabled={pending} onClick={() => act("disable")}>Disable</DecisionButton>}
  </section>;
}

export default Studio;
