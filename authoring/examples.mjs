import { record } from './shared.mjs';

// Runs the examples on the programs, then on every altered copy, and says what they prove:
// - {status: 'FAILED', failures: [{id, step, expected, observed}]}: known results contradict the examples.
// - {status: 'UNAVAILABLE', at}: example `at` gave no usable result. Without `at`, a `never` or `evaluation` copy could not be tested.
// - {status: 'UNPROVED', gaps}: every example also passes when an action or a refusal never happens, or when an evaluation returns something else.
// - {status: 'PASSED', gaps}: the proposal can be offered, with its gaps shown.
// A gap is {kind, rule, what, checked}, plus copyId if supplied. `checked` is true when every example passed on the copy, and false when nobody can tell.
//
// The host supplies:
// - run({programs, artifacts, scenario, altered, view}): runs one example in isolation and returns {outcome, rows, invocations}.
//   `outcome` is the runtime's comparison of `rows` with the expected results. One that does not follow from them is not used. Leave out `invocations` when nothing records which rules ran.
// - compile(copies, expires): the artifact of each copy in order, or null for one that did not compile. `expires` is on the performance.now() clock.
// - check(error): called before each copy, and with the error of a callback that failed. It throws to stop everything.
export async function verifyExamples({ programs, cases, artifacts, view }, altered, { run, compile, check, limitMs = 60_000, workers = 3 }) {
  const observe = async (programs, artifacts, scenario, altered) => {
    try { return reading(await run({ programs, artifacts, scenario, altered, ...(view && { view }) }), scenario, programs); }
    catch (error) { check(error); return null; }
  };
  const readings = [], failures = [];
  for (const [at, scenario] of cases.entries()) {
    const result = await observe(programs, artifacts, scenario, false);
    // A mismatch next to an unknown row does not say that the example is wrong.
    if (!result || !result.complete) return { status: 'UNAVAILABLE', at };
    if (result.row !== undefined) failures.push({ id: scenario.id, step: scenario.actions[result.row].id, expected: scenario.expected[result.row].facts, observed: result.rows[result.row].facts });
    readings.push(result);
  }
  if (failures.length) return { status: 'FAILED', failures };
  const expires = performance.now() + limitMs, results = [];
  let compiled = [];
  if (altered.length) {
    check();
    try { compiled = await compile(altered, expires); } catch (error) { check(error); }
    if (compiled?.length !== altered.length) compiled = [];
  }
  const examine = async ({ index, program }, artifact) => {
    if (!artifact) return null;
    const late = () => performance.now() >= expires;
    const copy = programs.map((item, at) => at === index ? program : item), copied = { ...artifacts, [program.entrypoint]: artifact };
    let unknown = false;
    for (const [at, scenario] of cases.entries()) {
      if (late()) return null;
      // An example in which this rule is known not to have run cannot change.
      if (readings[at].invocations && !readings[at].invocations.some(({ entrypoint }) => entrypoint === program.entrypoint)) continue;
      const result = await observe(copy, copied, scenario, true);
      // After an error, a malformed report or a late result, no other example can prove this copy. After an unknown row, one can.
      if (!result || late()) return null;
      if (result.row !== undefined) return true;
      if (!result.complete) unknown = true;
    }
    return unknown ? null : false;
  };
  const queue = altered.entries();
  await Promise.all(Array.from({ length: workers }, async () => {
    for (const [at, copy] of queue) {
      check();
      results[at] = await examine(copy, compiled[at]);
    }
  }));
  const gaps = altered.flatMap(({ kind, rule, what, copyId }, at) => results[at] === true ? []
    : [{ kind, rule, what, checked: results[at] === false, ...(copyId !== undefined && { copyId }) }]);
  const unproved = gaps.filter(({ kind }) => kind === 'never' || kind === 'evaluation');
  return { status: unproved.some(({ checked }) => !checked) ? 'UNAVAILABLE' : unproved.length ? 'UNPROVED' : 'PASSED', gaps };
}

// {rows, invocations, complete, row}: `row` is the first known contradiction. Null for a report that is malformed or about other actions,
// or whose outcome is not the one that its rows and the fixed facts give.
function reading(report, { actions, expected }, programs) {
  const { outcome, rows, invocations } = report ?? {};
  const fields = { KNOWN: 'facts,state,step', UNKNOWN: 'state,step' };
  if (!Array.isArray(rows) || rows.length !== actions.length || expected.length !== actions.length || rows.some((row, at) =>
    !record(row) || row.step !== actions[at].id || row.step !== expected[at].step || Object.keys(row).sort().join() !== fields[row.state]
      || row.state === 'KNOWN' && !(record(row.facts) && record(expected[at].facts)))) return null;
  if (invocations !== undefined && !(Array.isArray(invocations) && invocations.every(item =>
    actions.some(({ id }) => id === item?.step) && programs.some(({ entrypoint }) => entrypoint === item.entrypoint)))) return null;
  const unknown = rows.findIndex(({ state }) => state === 'UNKNOWN'), complete = unknown < 0;
  const row = rows.findIndex(({ state, facts }, at) => state === 'KNOWN' && ordered(facts) !== ordered(expected[at].facts));
  const [status, at] = row >= 0 ? ['FAIL', row] : complete ? ['PASS'] : ['INCONCLUSIVE', unknown];
  // Java reports a null row where Node leaves it out.
  if (outcome?.status !== status || (outcome.row ?? undefined) !== at) return null;
  return { rows, invocations, complete, ...(row >= 0 && { row }) };
}

// What a revision changes in the examples of the saved version: [{id, kept, changes}]. A new example is not listed.
// A change is {step, added: true}, {step, removed: true} or {step, part, name, before, after}. Steps are counted from 1;
// step 0 is the starting state. `before` or `after` is left out when there was or is no such value. An explicit null is a value.
export function changedExamples(saved, cases) {
  const rows = ({ initial, actions, expected }) => [{ initial }, ...actions.map(({ id, operation, args }, at) => ({ action: { id, operation }, args, facts: expected[at].facts }))];
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const differences = (was, is, name = '') => [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap(key => {
    const [before, after] = [was[key], is[key]], path = name + key;
    if (record(before) && record(after) && Object.keys(before).length && Object.keys(after).length) return differences(before, after, `${path}.`);
    return ordered(before) === ordered(after) ? [] : [{ name: path, ...(before !== undefined && { before }), ...(after !== undefined && { after }) }];
  });
  return saved.flatMap(old => {
    const now = cases.find(({ id }) => id === old.id);
    if (!now) return [{ id: old.id, kept: false, changes: [] }];
    const [first, second] = [rows(old), rows(now)];
    const changes = Array.from({ length: Math.max(first.length, second.length) }, (_, step) => !first[step] ? [{ step, added: true }]
      : !second[step] ? [{ step, removed: true }]
      : Object.keys(first[step]).flatMap(part => differences(first[step][part], second[step][part]).map(change => ({ step, part, ...change })))).flat();
    return changes.length ? [{ id: old.id, kept: true, changes }] : [];
  });
}
const ordered = value => JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : 1)) : item);
