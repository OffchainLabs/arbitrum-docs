import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stepMarks } from '../../components/widgets/FlowDiagram/marks.ts';
import type { Step } from '../../components/widgets/FlowDiagram/model.ts';
import { resolveMap } from './map-layout.ts';
import type { DiagramFlow, DiagramStep, MapSpec, ProjectConfig } from './types.ts';

const widget = (fill: string) => ({
  accent: fill,
  fill: [fill, fill] as [string, string],
  border: [fill, fill] as [string, string],
});

const config: ProjectConfig = {
  lanes: {
    top: { label: 'Top', short: 'top', widget: widget('#111111') },
    bottom: { label: 'Bottom', short: 'bottom', widget: widget('#222222') },
  },
  kinds: {
    box: {
      label: 'Box',
      svg: { fill: '#000000', title: '#111111', sub: '#222222' },
      widget: { fill: '#333333', title: '#444444', sub: '#555555', shape: 'rounded' },
    },
  },
  repos: {},
  groups: {
    team: { label: 'Run by the team', short: 'Team' },
    brand: {
      label: 'Run by Brand',
      short: 'Brand',
      logo: { width: 158, height: 34, paths: ['M0 0Z'] },
    },
  },
  map: { box: [100, 40], boundary: 'Cross', optional: 'Optional' },
  svg: { canvas: [1, 1], cols: [0], rows: [0], box: [1, 1], scale: 1, offset: [0, 0] },
};

const step = (id: string, parts: string[], edges: string[]): DiagramStep => ({
  id,
  title: id,
  text: id,
  parts,
  edges,
  cites: [],
  lane: 'top',
});

// Two parts in the top band joined by one edge, one part in the bottom band. Step one uses the
// edge; step two lights only part c, so its badge sits on c.
function demo(map: Partial<MapSpec> = {}, edges: MapSpec['edges'] = {}): DiagramFlow {
  return {
    id: 'demo',
    title: 'Demo',
    showLanes: true,
    parts: [
      { id: 'a', label: 'A', kind: 'box', lane: 'top' },
      { id: 'b', label: 'B', kind: 'box', lane: 'top' },
      { id: 'c', label: 'C', kind: 'box', lane: 'bottom' },
    ],
    edges: [{ id: 'ab', source: 'a', target: 'b', label: 'Go', both: false, style: 'solid' }],
    steps: [step('one', ['a', 'b'], ['ab']), step('two', ['c'], [])],
    file: 'flows/demo.md',
    map: {
      size: [600, 300],
      bands: { top: [10, 10, 580, 120], bottom: [10, 170, 580, 120] },
      parts: { a: [100, 60], b: [400, 60], c: [100, 220] },
      edges,
      groups: [],
      ...map,
    },
  };
}

test('routes an edge between the facing borders, with the badge halfway', () => {
  const map = resolveMap(demo(), config);
  assert.deepEqual(map.edges['ab']!.points, [
    { x: 150, y: 60 },
    { x: 350, y: 60 },
  ]);
  assert.deepEqual(map.edges['ab']!.mark, { x: 250, y: 60 });
  assert.equal(map.edges['ab']!.label!.anchor, 'middle');
  assert.ok(map.edges['ab']!.label!.y < 60, 'label above the edge');
});

test('a two-way edge points each label the way it runs, and widens its chip', () => {
  const flow = demo();
  flow.edges = [
    {
      id: 'ab',
      source: 'a',
      target: 'b',
      label: 'Go',
      backLabel: 'Back',
      both: true,
      style: 'solid',
    },
  ];
  const map = resolveMap(flow, config);
  assert.equal(map.edges['ab']!.label!.arrow, '→');
  assert.equal(map.edges['ab']!.backLabel!.arrow, '←');
  // "→ Go" is four characters at 11 units and 0.6em, plus 5 units of padding a side.
  assert.equal(map.edges['ab']!.label!.width, Math.ceil(4 * 11 * 0.6) + 10);
});

test('a one-way edge label has no arrow', () => {
  const map = resolveMap(demo(), config);
  assert.equal(map.edges['ab']!.label!.arrow, undefined);
});

test('draws the boundary midway between the two bands', () => {
  const map = resolveMap(demo(), config);
  assert.equal(map.boundary!.y, 150);
  assert.deepEqual([map.boundary!.x1, map.boundary!.x2], [10, 590]);
});

test('draws a group outline 8 units around its parts', () => {
  const map = resolveMap(demo({ groups: [{ group: 'team', parts: ['a'] }] }), config);
  const [group] = map.groups;
  assert.deepEqual([group!.x, group!.y, group!.width, group!.height], [42, 32, 116, 56]);
  assert.equal(group!.text, 'Team');
});

test('a group with a logo draws the logo after its prefix, sized from the viewBox', () => {
  const map = resolveMap(
    demo({ groups: [{ group: 'brand', parts: ['a'], label: 'incl.', at: [40, 110] }] }),
    config,
  );
  const [group] = map.groups;
  // 14 units tall, so 66 wide; "incl." is estimated at 33, then a 4-unit gap.
  assert.deepEqual(group!.logo, { x: 77, y: 99.5, width: 66, height: 14 });
  assert.equal(group!.label.width, 33 + 4 + 66 + 10);
  assert.equal(group!.text, 'incl.');
});

test('a group with a logo and no label draws the logo alone', () => {
  const map = resolveMap(demo({ groups: [{ group: 'brand', parts: ['a'] }] }), config);
  const [group] = map.groups;
  assert.equal(group!.text, '');
  assert.equal(group!.logo!.x, group!.label.x);
});

test('rejects a diagonal segment', () =>
  assert.throws(
    () =>
      resolveMap(
        demo(
          {},
          {
            ab: {
              points: [
                [150, 60],
                [350, 70],
              ],
            },
          },
        ),
        config,
      ),
    /flows\/demo\.md: map: edge "ab" segment 1 is neither horizontal nor vertical/,
  ));

test('rejects a route that does not end on the target border', () =>
  assert.throws(
    () =>
      resolveMap(
        demo(
          {},
          {
            ab: {
              points: [
                [150, 60],
                [340, 60],
              ],
            },
          },
        ),
        config,
      ),
    /edge "ab" does not end on the border of "b"/,
  ));

test('rejects an edge that runs through another part', () => {
  const flow = demo({ parts: { a: [100, 60], b: [400, 60], c: [100, 220], d: [250, 60] } });
  flow.parts.push({ id: 'd', label: 'D', kind: 'box', lane: 'top' });
  assert.throws(() => resolveMap(flow, config), /edge "ab" runs through "d"/);
});

test('rejects two parts closer than the gap', () =>
  assert.throws(
    () => resolveMap(demo({ parts: { a: [100, 60], b: [205, 60], c: [100, 220] } }), config),
    /parts "a" and "b" are closer than 12/,
  ));

test('rejects a part outside its band', () =>
  assert.throws(
    () => resolveMap(demo({ parts: { a: [100, 60], b: [400, 60], c: [100, 150] } }), config),
    /part "c" is outside its bottom band/,
  ));

test('rejects a label on a part', () =>
  assert.throws(
    () => resolveMap(demo({}, { ab: { label: [100, 64] } }), config),
    /overlaps part "a"/,
  ));

test('rejects an edge label that sits on its own edge', () =>
  assert.throws(
    () => resolveMap(demo({}, { ab: { label: [250, 66] } }), config),
    /edge "ab" runs through edge "ab" label/,
  ));

test('rejects a step badge under an edge label', () =>
  assert.throws(
    () => resolveMap(demo({}, { ab: { mark: [250, 40] } }), config),
    /path "default" badge "1" \(edge:ab\) overlaps edge "ab" label/,
  ));

test('rejects two edges that cross', () => {
  // cb climbs from c past the right of a, crosses ab at x 250, and enters b from above.
  const flow = demo(
    {},
    {
      cb: {
        points: [
          [140, 200],
          [140, 150],
          [250, 150],
          [250, 20],
          [400, 20],
          [400, 40],
        ],
      },
    },
  );
  flow.edges.push({ id: 'cb', source: 'c', target: 'b', label: '', both: false, style: 'solid' });
  assert.throws(() => resolveMap(flow, config), /edges "ab" and "cb" cross or overlap/);
});

test('rejects two labels that overlap', () =>
  assert.throws(
    () => resolveMap(demo({}, { ab: { label: [30, 30], anchor: 'start' } }), config),
    /edge "ab" label overlaps band "top" label/,
  ));

test('rejects a title wider than its box', () => {
  const flow = demo();
  flow.parts[0]!.label = 'Abcdefghijkl';
  assert.throws(
    () => resolveMap(flow, config),
    /part "a" label "Abcdefghijkl" is wider than its box/,
  );
});

test('rejects a part with no position, a position for an unlisted part, and an unknown route', () => {
  assert.throws(
    () => resolveMap(demo({ parts: { a: [100, 60], b: [400, 60] } }), config),
    /part "c" has no position/,
  );
  assert.throws(
    () =>
      resolveMap(
        demo({ parts: { a: [100, 60], b: [400, 60], c: [100, 220], e: [400, 220] } }),
        config,
      ),
    /position for unlisted part "e"/,
  );
  assert.throws(() => resolveMap(demo({}, { zz: {} }), config), /route for unknown edge "zz"/);
});

test('rejects a group that project.yaml does not list', () =>
  assert.throws(
    () => resolveMap(demo({ groups: [{ group: 'nope', parts: ['a'] }] }), config),
    /group "nope" is not in project\.yaml groups/,
  ));

test('rejects a group outline over a part outside the group', () =>
  // b and c span the whole left of the map, so the outline takes in a.
  assert.throws(
    () => resolveMap(demo({ groups: [{ group: 'team', parts: ['b', 'c'] }] }), config),
    /group "team" outline overlaps part "a"/,
  ));

test('a step that lights no edge puts its badge on the top right corner of its first part', () => {
  const map = resolveMap(demo(), config);
  const steps = [
    { actors: ['a', 'b'], edges: ['ab'] },
    { actors: ['c'], edges: [] },
    { actors: ['a', 'b'], edges: ['ab'] },
  ] as unknown as Step[];
  assert.deepEqual(stepMarks(steps, map), [
    { key: 'edge:ab', steps: [0, 2], text: '1, 3', point: { x: 250, y: 60 } },
    { key: 'part:c', steps: [1], text: '2', point: { x: 146, y: 200 } },
  ]);
});
