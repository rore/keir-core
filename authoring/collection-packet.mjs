// The host supplies the collection fields separately from the program's inputs.
const collectionObject = properties => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});
const count = { type: 'integer', minimum: 0, maximum: 64 };
const text = { type: 'string' };
const collectionExpected = collectionObject({
  groups: { type: 'array', maxItems: 64, items: collectionObject({
    id: text, matched: count,
    shown: { type: 'array', maxItems: 64, items: text, description: 'Exact action IDs in display order, after the limit.' },
  }), description: 'Expected group results in display order. Include empty fixed sections.' },
  hidden: count,
  belowCutoff: count,
});

export function collectionTool(legacy, validCollectionFields) {
  return (isolation, entries, ...rest) => {
    const tool = legacy(isolation, entries, ...rest);
    const candidate = tool.parameters.properties.candidate.properties;
    const view = candidate?.view;
    const { entrypoint, fields } = isolation?.collection ?? {};
    if (!view || !entries?.some(entry => entry.entrypoints[entrypoint]?.consumer?.kind === 'EVALUATION')
        || !validCollectionFields(fields)) return tool;

    const [ordinary] = view.anyOf;
    const sortFields = Object.keys(fields.sort);
    const collection = collectionObject({
      groupBy: fields.groups.length ? { anyOf: [{ type: 'string', enum: fields.groups }, { type: 'null' }] } : { type: 'null' },
      order: { type: 'array', maxItems: sortFields.length ? 3 : 0,
        description: 'Order within each group. Distinct fields only. Missing placement is independent of direction.',
        items: collectionObject({
          field: { type: 'string', ...(sortFields.length && { enum: sortFields }) },
          direction: { type: 'string', enum: ['asc', 'desc'] },
          missing: { type: 'string', enum: ['first', 'last'] },
        }) },
      limit: { anyOf: [{ type: 'integer', minimum: 1, maximum: fields.maxPerGroup }, { type: 'null' }],
        description: 'Maximum displayed records per group, or null. All matching records are ordered before applying the limit.' },
    });
    view.anyOf.push(collectionObject({ ...ordinary.properties, entrypoint: { type: 'string', enum: [entrypoint] }, collection }));
    const cases = candidate.cases;
    cases.items = { anyOf: [cases.items, collectionObject({ ...cases.items.properties, collectionExpected })] };
    return tool;
  };
}

function hasFields(value, schema) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === schema.required.length && schema.required.every(key => Object.hasOwn(value, key));
}

function validExpected(expected, actions, { collection, sections }) {
  if (!hasFields(expected, collectionExpected) || !Array.isArray(expected.groups) || expected.groups.length > 64
      || ![expected.hidden, expected.belowCutoff].every(value => Number.isInteger(value) && value >= 0 && value <= actions.length))
    return false;
  const fixed = collection.groupBy === null;
  if (fixed && expected.groups.length !== sections.length) return false;
  const groupIds = new Set();
  const unused = new Set(actions.map(({ id }) => id));
  let matched = 0;
  for (const [index, group] of expected.groups.entries()) {
    if (!hasFields(group, collectionExpected.properties.groups.items)
        || typeof group.id !== 'string' || !group.id.length || !group.id.isWellFormed() || new TextEncoder().encode(group.id).length > 256
        || groupIds.has(group.id) || fixed && group.id !== sections[index].id
        || !Number.isInteger(group.matched) || group.matched < (fixed ? 0 : 1) || group.matched > actions.length
        || !Array.isArray(group.shown) || group.shown.length !== Math.min(group.matched, collection.limit ?? group.matched)
        || !Array.from(group.shown).every(id => unused.delete(id))) return false;
    groupIds.add(group.id);
    matched += group.matched;
  }
  return matched + expected.hidden === actions.length && unused.size === expected.hidden + expected.belowCutoff;
}

export function collectionCandidate(legacy, validCollection) {
  return (args, isolation, entries) => {
    const view = args?.candidate?.view;
    if (!view || !Object.hasOwn(view, 'collection')) return legacy(args, isolation, entries);
    const { collection, ...ordinary } = view;
    const { entrypoint, fields } = isolation?.collection ?? {};
    if (ordinary.entrypoint !== entrypoint
        || !entries?.some(entry => entry.entrypoints[entrypoint]?.consumer?.kind === 'EVALUATION')
        || !validCollection(collection, fields, ordinary.sections)
        || new TextEncoder().encode(JSON.stringify(args.candidate)).length > 65536)
      return { problem: { path: '/candidate/view/collection', expected: 'a collection using the declared fields and bounds' } };
    const { cases } = args.candidate;
    if (!Array.isArray(cases) || cases.length > 16 || !Array.from(cases).every(row => row && typeof row === 'object' && !Array.isArray(row)))
      return { problem: { path: '/candidate/cases', expected: 'ordered collection examples' } };
    const result = legacy({ ...args, candidate: { ...args.candidate, view: ordinary,
      cases: cases.map(({ collectionExpected, ...row }) => row) } }, isolation, entries);
    if (!result.candidate) return result;
    for (const [index, scenario] of result.candidate.cases.entries()) {
      const expected = cases[index].collectionExpected;
      if (!validExpected(expected, scenario.actions, view))
        return { problem: { path: `/candidate/cases/${index}/collectionExpected`, expected: 'independent group membership, order and counts' } };
      scenario.collectionExpected = structuredClone(expected);
    }
    result.candidate.view.collection = structuredClone(collection);
    return result;
  };
}
