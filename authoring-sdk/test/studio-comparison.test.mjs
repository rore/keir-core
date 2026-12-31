// Run in a consumer with the installed SDK, React and react-dom.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Studio } from '@keir/authoring/studio';

const rules = [{ entrypoint: 'Review', event: 'Review a paper', actions: [] }];
const source = (params, collection) => ({
  review: { rules, gaps: [] }, cases: [], agreement: {},
  ...(params && { params }),
  view: { entrypoint: 'Review', sectionField: 'section', sections: [{ id: 'main', label: 'Papers' }], collection },
});
const order = [
  { field: 'author', direction: 'asc', missing: 'last' },
  { field: 'year', direction: 'desc', missing: 'first' },
];
const live = source({}, { groupBy: null, order, limit: 4 });
const proposal = source({ exclude: [] }, { groupBy: 'journal', order: [...order].reverse(), limit: null });
const state = { version: 8, messages: [],
  active: { revisionId: 'live-a', source: live },
  draft: { revisionId: 'draft-b', source: proposal } };
const compareWith = (kind, id, { params, view }) => ({ kind, id, source: { rules, params, view } });
const render = (value = state) => renderToStaticMarkup(createElement(Studio, { state: value, pending: false, act: async () => false }));
const changes = markup => markup.split('<section aria-label="What changes">')[1]?.split('<h4>What it does</h4>')[0] ?? '';

test('proposals label the exact comparison source, separately from Live', () => {
  const markup = render({ ...state, proposal: { id: 'offer-q', source: proposal,
    comparison: compareWith('proposal', 'offer-p', live) } });
  assert.match(markup, /What changes from Previous proposal offer-p/);
  assert.match(markup, /Live revision live-a is in use/);
  assert.doesNotMatch(markup, /What changes from Draft draft-b|The rule reads the same as before/);
  const comparison = changes(markup);
  assert.match(comparison, /<h6>exclude<\/h6>.*Previous proposal.*Not set.*Proposed.*\[\]/s);
  assert.match(comparison, /<h6>Group by<\/h6>.*Fixed sections.*Field &quot;journal&quot;/s);
  assert.match(comparison, /<h6>Sort order<\/h6>.*author&quot; \(ascending, missing last\)\n&quot;year.*year&quot; \(descending, missing first\)\n&quot;author/s);
  assert.match(comparison, /<h6>Limit<\/h6>.*Previous proposal.*4.*Proposed.*Unlimited/s);
});

test('a limit-only change is visible and legacy proposals have no invented comparison', () => {
  const limited = source({}, { ...live.view.collection, limit: null });
  const offer = { id: 'offer', source: limited };
  const label = 'What changes from Live live-a';
  const markup = render({ ...state, proposal: { ...offer, comparison: compareWith('live', 'live-a', live) } });
  assert.ok(markup.includes(label));
  assert.match(changes(markup), /<h6>Limit<\/h6>.*<dt>Live<\/dt><dd[^>]*>4<\/dd>.*<dt>Proposed<\/dt><dd[^>]*>Unlimited<\/dd>/s);
  assert.doesNotMatch(markup, /The rule reads the same as before/);
  assert.doesNotMatch(render({ ...state, proposal: offer }), /What changes from/);
  assert.ok(render().includes(label), 'A saved Draft still compares to the active Live revision.');
});

test('structured changes preserve exact case, whitespace and grouping identity', () => {
  const previous = source({ tag: 'alpha beta', flag: false, Flag: true }, { groupBy: null, order: [], limit: 3 });
  const current = source({ tag: 'alpha  beta', flag: true, Flag: false }, { groupBy: 'None', order: [], limit: 3 });
  const markup = changes(render({ ...state, proposal: { id: 'offer', source: current,
    comparison: compareWith('live', 'live-a', previous) } }));
  assert.match(markup, /<h6>tag<\/h6>.*&quot;alpha beta&quot;<\/dd>.*&quot;alpha  beta&quot;<\/dd>/s);
  assert.match(markup, /<h6>flag<\/h6>.*>false<\/dd>.*>true<\/dd>/s);
  assert.match(markup, /<h6>Flag<\/h6>.*>true<\/dd>.*>false<\/dd>/s);
  assert.match(markup, /<h6>Group by<\/h6>.*>Fixed sections<\/dd>.*>Field &quot;None&quot;<\/dd>/s);
  assert.doesNotMatch(markup, /The rule reads the same as before/);
});
