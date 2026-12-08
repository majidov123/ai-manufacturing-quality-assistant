import test from 'node:test';
import assert from 'node:assert/strict';
import { explain } from './report.js';
import { loadLines } from './data.js';

const [a, b, c] = loadLines();

function mockModel(t, content) {
  return t.mock.method(globalThis, 'fetch', async () => Response.json({message: {content}}));
}

test('Line B preserves the line comparison and peak batch', async t => {
  const mock = mockModel(t, '{"choice":"temperature"}');
  const output = await explain(b);
  const request = JSON.parse(mock.mock.calls[0].arguments[1].body);
  const evidence = JSON.parse(request.messages[1].content);
  assert.deepEqual(evidence.flagged_batches.map(row => row.batch), [45, 46, 47]);
  assert.match(output, /2.51% of inspected units, above the 1.61% baseline/);
  assert.match(output, /Batch 46 .*10.71% against a 3.22% limit/);
  assert.match(output, /Lower seal temperatures/);
});

test('Discards fabricated specifications and Markdown', async t => {
  mockModel(t, '**All units met specifications**');
  const output = await explain(a);
  assert.match(output, /One batch exceeded the upper control limit \(38\)/);
  assert.doesNotMatch(output, /specifications|\*\*/);
  assert.match(output, /No valid AI/);
});

test('Line C excludes unsupported temperature explanations', async t => {
  mockModel(t, '{"choice":"temperature"}');
  const output = await explain(c);
  assert.match(output, /None of the 24/);
  assert.doesNotMatch(output, /Lower seal temperatures/);
});
