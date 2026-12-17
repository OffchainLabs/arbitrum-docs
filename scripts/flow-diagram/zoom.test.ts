import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FLOWS } from '../../components/widgets/FlowDiagram/flows.generated.ts';
import { stepMarks } from '../../components/widgets/FlowDiagram/marks.ts';
import { type Flow, type FlowMap, flowPaths } from '../../components/widgets/FlowDiagram/model.ts';
import {
  MAX_ZOOM,
  WHOLE_MAP,
  ZOOM_MARGIN,
  partsBox,
  stepFocus,
  toView,
  zoomView,
} from '../../components/widgets/FlowDiagram/zoom.ts';

const MAP: FlowMap = {
  width: 1000,
  height: 500,
  box: { width: 100, height: 50 },
  nodes: { a: { x: 100, y: 100 }, b: { x: 300, y: 100 }, far: { x: 950, y: 450 } },
  edges: {},
  bands: [],
  groups: [],
};

test('no focus shows the whole map', () => {
  assert.deepEqual(zoomView(MAP, null), WHOLE_MAP);
});

test('a small focus zooms to MAX_ZOOM and centers it', () => {
  const focus = { x: 400, y: 200, width: 100, height: 50 };
  const view = zoomView(MAP, focus);
  assert.equal(view.scale, MAX_ZOOM);
  const center = toView(view, { x: 450, y: 225 });
  assert.ok(Math.abs(center.x - MAP.width / 2) < 1e-9);
  assert.ok(Math.abs(center.y - MAP.height / 2) < 1e-9);
});

test('a focus wider than the map stays at scale 1', () => {
  const view = zoomView(MAP, { x: 0, y: 0, width: 1000, height: 100 });
  assert.equal(view.scale, 1);
  assert.deepEqual(view, WHOLE_MAP);
});

test('the scale fits the focus plus the margin on both axes', () => {
  const focus = { x: 100, y: 100, width: 600, height: 100 };
  const view = zoomView(MAP, focus);
  assert.ok(Math.abs(view.scale - MAP.width / (600 + 2 * ZOOM_MARGIN)) < 1e-9);
});

test('a focus at a corner clamps the view inside the map', () => {
  const box = partsBox(['far'], MAP)!;
  const view = zoomView(MAP, box);
  assert.equal(view.x, MAP.width - MAP.width / view.scale);
  assert.equal(view.y, MAP.height - MAP.height / view.scale);
  const corner = toView(view, { x: MAP.width, y: MAP.height });
  assert.ok(Math.abs(corner.x - MAP.width) < 1e-9 && Math.abs(corner.y - MAP.height) < 1e-9);
});

test('partsBox spans the boxes of the named parts and skips unknown ids', () => {
  assert.deepEqual(partsBox(['a', 'b', 'nope'], MAP), { x: 50, y: 75, width: 300, height: 50 });
  assert.equal(partsBox([], MAP), null);
});

test('every step of every mapped flow zooms in, with its lit parts inside the view', () => {
  for (const flow of Object.values(FLOWS) as Flow[]) {
    const map = flow.map;
    if (!map) continue;
    for (const path of flowPaths(flow)) {
      const marks = stepMarks(path.steps, map);
      path.steps.forEach((step, index) => {
        const view = zoomView(map, stepFocus(step, index, map, marks));
        const where = `${flow.id} ${path.id} step ${index + 1}`;
        assert.ok(view.scale >= 1 && view.scale <= MAX_ZOOM, where);
        const parts = partsBox(step.actors, map);
        if (!parts) return;
        const from = toView(view, parts);
        const to = toView(view, { x: parts.x + parts.width, y: parts.y + parts.height });
        assert.ok(from.x >= -1e-9 && from.y >= -1e-9, `${where}: parts start in view`);
        assert.ok(to.x <= map.width + 1e-9 && to.y <= map.height + 1e-9, `${where}: and end in it`);
      });
    }
  }
});

test('a frame that shows part of the map zooms only as far as the focus fits it', () => {
  const focus = { x: 400, y: 200, width: 120, height: 50 };
  const part = zoomView(MAP, focus, 0.3);
  assert.ok(Math.abs(part.scale - (MAP.width * 0.3) / (120 + 2 * ZOOM_MARGIN)) < 1e-9);
  assert.deepEqual(zoomView(MAP, focus, 0.15), WHOLE_MAP);
});
