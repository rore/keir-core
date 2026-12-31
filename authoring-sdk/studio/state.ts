import type { RuleFacts } from "./rule-changes";

export type StudioAction = "send" | "confirm" | "check" | "approve" | "activate" | "disable";
export type StudioSendOptions = { explainOnly?: boolean; edit?: {
  kind: "live" | "draft" | "proposal"; id: string; replaceOfferId?: string;
} };
export type EvaluationView = {
  entrypoint: string; sectionField: string; sections: readonly { id: string; label: string }[];
  collection?: { groupBy: string | null; order: readonly {
    field: string; direction: "asc" | "desc"; missing: "first" | "last";
  }[]; limit: number | null };
};
export type StudioSource = {
  review: { rules: RuleFacts[]; gaps: { rule: string; what: string; checked: boolean }[]; examples?: unknown[];
    dependencies?: { outcome: number; mode: "independent" | "linked"; links: { example: string;
      declaration: { fact: string; sameObject: string; condition: string; holds: string; otherwise?: string };
    }[] }[] };
  cases: unknown[];
  agreement: unknown;
  view?: EvaluationView;
  params?: Record<string, unknown>;
};
type ComparisonSource = { rules: RuleFacts[]; params?: StudioSource["params"]; view?: Pick<EvaluationView, "sections" | "collection"> };
export type StudioComparison = {
  kind: "live" | "draft" | "proposal";
  id: string;
  source: ComparisonSource;
};
export type StudioState = {
  version: number;
  messages: { role: string; text: string }[];
  proposal?: { source: StudioSource; id?: string; comparison?: StudioComparison };
  draft?: { revisionId: string; source: StudioSource; bundleDigest?: string; evidence?: { id: string; passed: boolean; eligible?: boolean; status?: string; configDigest?: string; cases: { rows: unknown; invocations: unknown }[] }; approved?: boolean; current?: boolean };
  active?: StudioState["draft"] | null;
  selection?: { status: "NOT_SET_UP" | "OFF" | "LIVE" | "BLOCKED"; revisionId?: string; reason?: string };
  replay?: { status: "COMPLETE" | "SAVED_UNCHECKED" | "INTERRUPTED"; revisionId?: string };
};
