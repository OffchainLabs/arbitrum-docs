import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EDGE_CORNER, edgePath } from '../../components/widgets/FlowDiagram/mapMetrics.ts';

test('a straight edge is one line', () => {
  assert.equal(
    edgePath([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]),
    'M0,0 L100,0',
  );
});

test('a bend is a curve that starts and ends one corner radius from the bend', () => {
  const r = EDGE_CORNER;
  assert.equal(
    edgePath([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ]),
    `M0,0 L${100 - r},0 Q100,0 100,${r} L100,100`,
  );
});

test('every bend of a two-bend edge is curved', () => {
  const d = edgePath([
    { x: 0, y: 0 },
    { x: 50, y: 0 },
    { x: 50, y: 80 },
    { x: 120, y: 80 },
  ]);
  assert.equal(d.match(/Q/g)?.length, 2);
});

test('a curve takes at most half of a short segment', () => {
  assert.equal(
    edgePath([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 100 },
    ]),
    'M0,0 L5,0 Q10,0 10,5 L10,100',
  );
});

test('a repeated point draws no curve and no NaN', () => {
  const d = edgePath([
    { x: 0, y: 0 },
    { x: 40, y: 0 },
    { x: 40, y: 0 },
    { x: 40, y: 60 },
  ]);
  assert.doesNotMatch(d, /NaN/);
  assert.match(d, /L40,60$/);
});
