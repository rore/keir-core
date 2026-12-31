import { createAuthoring, type FixedHost, type Host, type Provider, type Store } from '@keir/authoring';
import { readAuthoringConfig } from '@keir/authoring/authoring-config';
import { createAuthoringProvider } from '@keir/authoring/authoring-provider';

declare const host: Host;
declare const store: Store;
const native = createAuthoringProvider(readAuthoringConfig({}), {
  onUsage(usage) { usage.input_tokens.toFixed(); },
});
const provider: Provider = {
  preflight: native.preflight,
  async complete(request) {
    request.instructions.toUpperCase();
    request.tools.map(tool => tool.name);
    request.toolResult?.id.toUpperCase();
    return { continuation: request.continuation, text: '', calls: [], usage: { inputTokens: 0, outputTokens: 0 } };
  },
};
createAuthoring({
  host: {
    ...host,
    observeCase(input) {
      input.actor.toUpperCase();
      input.target.toUpperCase();
      return host.observeCase(input);
    },
  },
  store: {
    ...store,
    append(next, authorize) {
      if (typeof next.phase === 'object' && 'phase' in next.phase && next.phase.phase === 'RESULT') {
        next.phase.usage?.inputTokens.toFixed();
      }
      return store.append(next, authorize);
    },
  },
  provider,
  beforeDispatch({ actor, target, signal }) { return actor !== target && !signal?.aborted; },
});
const fixed: FixedHost = {
  id: host.id,
  models: [new Uint8Array()],
  semantics: host.semantics(),
  isolation: host.isolation(),
  observeCase: host.observeCase,
};
const authoring = createAuthoring({ host: fixed, provider, store });
void authoring.command({ actor: 'tester', sessionId: 'fixture', authorize() {} }, {
  action: 'send', operationId: 'edit', version: 1, text: 'Change the review reason.',
  edit: { kind: 'draft', id: 'revision', wording: { hook: 'Review', returnField: 'reason', expectedField: 'reason' } },
});
