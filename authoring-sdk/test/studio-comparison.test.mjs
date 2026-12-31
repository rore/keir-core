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

test('proposals label the exact comparison source, separately from Live', () => {
  const markup = render({ ...state, proposal: { id: 'offer-q', source: proposal,
    comparison: compareWith('proposal', 'offer-p', live) } });
  assert.match(markup, /What changes from Previous proposal offer-p/);
  assert.match(markup, /Live revision live-a is in use/);
  assert.doesNotMatch(markup, /What changes from Draft draft-b|The rule reads the same as before/);
  assert.match(markup, /Exclude.*Previous proposal.*not set.*Proposed.*\[\]/s);
  assert.match(markup, /Group by.*None.*journal/s);
  assert.match(markup, /Sort order.*author \(ascending, missing last\), then year \(descending, missing first\).*year \(descending, missing first\), then author \(ascending, missing last\)/s);
  assert.match(markup, /Limit.*Previous proposal.*4.*Proposed.*Unlimited/s);
});

test('a limit-only change is visible and legacy proposals have no invented comparison', () => {
  const limited = source({}, { ...live.view.collection, limit: null });
  const offer = { id: 'offer', source: limited };
  const label = 'What changes from Live live-a';
  const markup = render({ ...state, proposal: { ...offer, comparison: compareWith('live', 'live-a', live) } });
  assert.ok(markup.includes(label));
  assert.match(markup, /Limit.*<dt>Live<\/dt><dd><strong>4<\/strong>.*<dt>Proposed<\/dt><dd><strong>Unlimited<\/strong>/s);
  assert.doesNotMatch(markup, /The rule reads the same as before/);
  assert.doesNotMatch(render({ ...state, proposal: offer }), /What changes from/);
  assert.ok(render().includes(label), 'A saved Draft still compares to the active Live revision.');
});
