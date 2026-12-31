import { AuthoringError } from './authoring-provider.mjs';
import { compilerForModel } from './compiler.mjs';
import { digest, json, readFixedModel } from './identity.mjs';
import { readAuthoringCatalog } from './mini-app-authoring.mjs';
import { validateFixedIsolation } from './mini-app-preparation.mjs';
import { declaresSettings } from './preparation-packet.mjs';

function invalid(path) {
  return Object.assign(new AuthoringError('CONFIG_INVALID'), { path });
}

export function fixedHost(host) {
  if (!host || !Object.hasOwn(host, 'models')) return host;
  if (['discover', 'resolveDefinition', 'semantics', 'isolation', 'observeCase'].every(name => typeof host[name] === 'function'))
    return host;
  if (typeof host.id !== 'string' || !/^[A-Za-z0-9_.-]{1,128}$/.test(host.id) || host.id !== host.id.trim())
    throw invalid('/host/id');
  if (typeof host.observeCase !== 'function') throw invalid('/host/observeCase');
  for (const name of ['validatePlan', 'validateTrace']) {
    if (host[name] !== undefined && typeof host[name] !== 'function') throw invalid(`/host/${name}`);
  }
  if (host.discover !== undefined || host.resolveDefinition !== undefined
      || !Array.isArray(host.models) || host.models.length > 64) throw invalid('/host/models');
  const hooks = new Map(), domains = new Set(), definitions = new Map();
  const entries = Array.from(host.models, (bytes, index) => {
    const path = `/host/models/${index}`;
    let parsed;
    try { parsed = readFixedModel(bytes); } catch { throw invalid(path); }
    const { model, dcmBytes } = parsed;
    const { format, domain, types, entrypoints, capabilities, params } = model;
    const definitionId = digest(dcmBytes);
    const domainKey = json(domain);
    if (domains.has(domainKey)) throw invalid(path);
    domains.add(domainKey);
    const modelRef = { digest: definitionId, domainId: domain.id, domainVersion: domain.version };
    const compiler = compilerForModel(model);
    const definitionsByHook = new Map();
    for (const hook of Object.keys(entrypoints)) {
      if (hooks.has(hook) && hooks.get(hook) !== domain.id) throw invalid(path);
      hooks.set(hook, domain.id);
      definitionsByHook.set(hook, { definitionId, dcmBytes, pins: { hook, compiler, modelRef } });
    }
    definitions.set(definitionId, definitionsByHook);
    return { model: modelRef, format, domain, types, entrypoints, capabilities,
       ...(declaresSettings(model) && { params }) };
  });
  entries.sort((a, b) => a.model.digest.localeCompare(b.model.digest, 'en'));
  const catalog = { snapshot: digest(json(entries)).slice(7), status: 'COMPLETE', entries };
  const discover = () => catalog;
  try { readAuthoringCatalog({ discover }, { authorize() {} }); }
  catch (error) { throw Object.assign(error, { path: '/host/models' }); }

  function declaration(name) {
    const path = `/host/${name}`;
    const value = host[name];
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid(path);
    try { return structuredClone(value); } catch { throw invalid(path); }
  }
  const semantics = declaration('semantics'), isolation = declaration('isolation');
  validateFixedIsolation(isolation, new Set(hooks.keys()));
  return {
    id: host.id, discover, semantics: () => semantics, isolation: () => isolation,
    resolveDefinition({ model, entrypoint }) {
      const definition = definitions.get(model)?.get(entrypoint);
      if (definition)
        return { ...definition, dcmBytes: Buffer.from(definition.dcmBytes), pins: structuredClone(definition.pins) };
    },
    observeCase: host.observeCase.bind(host),
    validatePlan: host.validatePlan?.bind(host),
    validateTrace: host.validateTrace?.bind(host),
  };
}
