import type { RuleFacts } from "./rule-changes";

export type StudioAction = "send" | "confirm" | "check" | "approve" | "activate" | "disable";
export type StudioSource = {
  review: { rules: RuleFacts[]; gaps: { rule: string; what: string; checked: boolean }[]; examples?: unknown[] };
  cases: unknown[];
  agreement: unknown;
};
export type StudioState = {
  version: number;
  messages: { role: string; text: string }[];
  proposal?: { source: StudioSource };
  draft?: { revisionId: string; source: StudioSource; bundleDigest?: string; evidence?: { id: string; passed: boolean; eligible?: boolean; status?: string; cases: { rows: unknown; invocations: unknown }[] }; approved?: boolean };
  active?: StudioState["draft"] | null;
};
