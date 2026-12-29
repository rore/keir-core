import type { RuleFacts } from "./rule-changes";

export type StudioAction = "send" | "confirm" | "check" | "approve" | "activate" | "disable";
export type StudioSendOptions = { explainOnly?: boolean; edit?: {
  kind: "live" | "draft" | "proposal"; id: string; replaceOfferId?: string;
} };
export type EvaluationView = { entrypoint: string; sectionField: string; sections: { id: string; label: string }[] };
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
export type StudioState = {
  version: number;
  messages: { role: string; text: string }[];
  proposal?: { source: StudioSource; id?: string };
  draft?: { revisionId: string; source: StudioSource; bundleDigest?: string; evidence?: { id: string; passed: boolean; eligible?: boolean; status?: string; configDigest?: string; cases: { rows: unknown; invocations: unknown }[] }; approved?: boolean; current?: boolean };
  active?: StudioState["draft"] | null;
  selection?: { status: "NOT_SET_UP" | "OFF" | "LIVE" | "BLOCKED"; revisionId?: string; reason?: string };
  replay?: { status: "COMPLETE" | "SAVED_UNCHECKED" | "INTERRUPTED"; revisionId?: string };
};
