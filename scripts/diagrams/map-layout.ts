import {
  BAND_LABEL,
  BOX_PAD,
  MAP_TEXT,
  badgeBox,
  chipBox,
  chipLabel,
  logoChip,
  textWidth,
} from '../../components/widgets/FlowDiagram/mapMetrics.ts';
import { stepMarks } from '../../components/widgets/FlowDiagram/marks.ts';
import type {
  Anchor,
  FlowMap,
  MapBox,
  MapEdge,
  MapLabel,
  Point,
  Step,
} from '../../components/widgets/FlowDiagram/model.ts';
import type { DiagramEdge, DiagramFlow, MapSpec, Port, ProjectConfig, Side } from './types.ts';

// The least space between two part boxes, and between a box and the canvas edge.
const BOX_GAP = 12;
// A group outline sits this far outside its parts.
const GROUP_PAD = 8;

type Box = MapBox;

class MapError {
  readonly file: string;
  constructor(file: string) {
    this.file = file;
  }
  fail(message: string): never {
    throw new Error(`${this.file}: map: ${message}`);
  }
}

const overlaps = (a: Box, b: Box, gap = 0) =>
  a.x < b.x + b.width + gap &&
  b.x < a.x + a.width + gap &&
  a.y < b.y + b.height + gap &&
  b.y < a.y + a.height + gap;

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

function portPoint(center: Point, size: { width: number; height: number }, port: Port): Point {
  const [side, offset] = typeof port === 'string' ? [port, 0] : port;
  const halfW = size.width / 2;
  const halfH = size.height / 2;
  if (side === 'e') return { x: center.x + halfW, y: center.y + offset };
  if (side === 'w') return { x: center.x - halfW, y: center.y + offset };
  if (side === 'n') return { x: center.x + offset, y: center.y - halfH };
  return { x: center.x + offset, y: center.y + halfH };
}

const sideOf = (port: Port): Side => (typeof port === 'string' ? port : port[0]);
const horizontal = (side: Side) => side === 'e' || side === 'w';

/** The default ports: side by side when the boxes share a row, else top and bottom. */
function defaultPorts(from: Point, to: Point, size: { width: number; height: number }) {
  if (Math.abs(to.y - from.y) < size.height) {
    return to.x > from.x ? (['e', 'w'] as const) : (['w', 'e'] as const);
  }
  if (Math.abs(to.x - from.x) < size.width) {
    return to.y > from.y ? (['s', 'n'] as const) : (['n', 's'] as const);
  }
  return to.y > from.y ? (['s', to.x > from.x ? 'w' : 'e'] as const) : (['n', 's'] as const);
}

/** An orthogonal route between two ports, with at most two bends. */
function route(p1: Point, side1: Side, p2: Point, side2: Side): Point[] {
  const h1 = horizontal(side1);
  const h2 = horizontal(side2);
  if (h1 && h2) {
    if (p1.y === p2.y) return [p1, p2];
    const mx = (p1.x + p2.x) / 2;
    return [p1, { x: mx, y: p1.y }, { x: mx, y: p2.y }, p2];
  }
  if (!h1 && !h2) {
    if (p1.x === p2.x) return [p1, p2];
    const my = (p1.y + p2.y) / 2;
    return [p1, { x: p1.x, y: my }, { x: p2.x, y: my }, p2];
  }
  if (h1) return [p1, { x: p2.x, y: p1.y }, p2];
  return [p1, { x: p1.x, y: p2.y }, p2];
}

const segmentLength = (a: Point, b: Point) => Math.abs(b.x - a.x) + Math.abs(b.y - a.y);

/** The point halfway along the route. On a vertical segment, 14 units to its left. */
function halfway(points: Point[]): Point {
  const total = points.slice(1).reduce((sum, p, i) => sum + segmentLength(points[i]!, p), 0);
  let left = total / 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const len = segmentLength(a, b);
    if (left <= len) {
      const f = len === 0 ? 0 : left / len;
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f;
      return a.x === b.x ? { x: x - 14, y } : { x, y };
    }
    left -= len;
  }
  return points.at(-1)!;
}

/** The longest segment of the route, where a label goes by default. */
function longest(points: Point[]): [Point, Point] {
  let best: [Point, Point] = [points[0]!, points[1]!];
  for (let i = 2; i < points.length; i++) {
    const seg: [Point, Point] = [points[i - 1]!, points[i]!];
    if (segmentLength(...seg) > segmentLength(...best)) best = seg;
  }
  return best;
}

/** A label by the middle of the longest segment: above a horizontal one, right of a vertical. */
function defaultSpot(points: Point[], back: boolean): { point: Point; anchor: Anchor } {
  const [a, b] = longest(points);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (a.y === b.y) {
    return { point: { x: mid.x, y: back ? mid.y + 22 : mid.y - 14 }, anchor: 'middle' };
  }
  return back
    ? { point: { x: mid.x - 10, y: mid.y + 4 }, anchor: 'end' }
    : { point: { x: mid.x + 8, y: mid.y + 4 }, anchor: 'start' };
}

const toPoint = ([x, y]: [number, number]): Point => ({ x, y });

function onBorder(point: Point, box: Box): boolean {
  const onX = point.x === box.x || point.x === box.x + box.width;
  const onY = point.y === box.y || point.y === box.y + box.height;
  const withinX = point.x >= box.x && point.x <= box.x + box.width;
  const withinY = point.y >= box.y && point.y <= box.y + box.height;
  return (onX && withinY) || (onY && withinX);
}

/** Whether the segment enters the box interior. */
function segmentEnters(a: Point, b: Point, box: Box): boolean {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  return maxX > box.x && minX < box.x + box.width && maxY > box.y && minY < box.y + box.height;
}

interface Segment {
  edge: string;
  a: Point;
  b: Point;
}

/** Two segments of different edges cross or run along each other. */
function segmentsMeet(s: Segment, t: Segment): boolean {
  const sH = s.a.y === s.b.y;
  const tH = t.a.y === t.b.y;
  const between = (v: number, p: number, q: number) => v > Math.min(p, q) && v < Math.max(p, q);
  if (sH && tH) {
    return (
      s.a.y === t.a.y &&
      Math.max(Math.min(s.a.x, s.b.x), Math.min(t.a.x, t.b.x)) <
        Math.min(Math.max(s.a.x, s.b.x), Math.max(t.a.x, t.b.x))
    );
  }
  if (!sH && !tH) {
    return (
      s.a.x === t.a.x &&
      Math.max(Math.min(s.a.y, s.b.y), Math.min(t.a.y, t.b.y)) <
        Math.min(Math.max(s.a.y, s.b.y), Math.max(t.a.y, t.b.y))
    );
  }
  const [h, v] = sH ? [s, t] : [t, s];
  return between(v.a.x, h.a.x, h.b.x) && between(h.a.y, v.a.y, v.b.y);
}

function resolveEdge(
  err: MapError,
  edge: DiagramEdge,
  spec: MapSpec['edges'][string] | undefined,
  nodes: Record<string, Point>,
  boxes: Record<string, Box>,
  size: { width: number; height: number },
): MapEdge {
  const from = nodes[edge.source]!;
  const to = nodes[edge.target]!;
  let points: Point[];
  if (spec?.points) {
    if (spec.from || spec.to) err.fail(`edge "${edge.id}" has points and from or to`);
    points = spec.points.map(toPoint);
  } else {
    const [fromDefault, toDefault] = defaultPorts(from, to, size);
    const fromPort = spec?.from ?? fromDefault;
    const toPort = spec?.to ?? toDefault;
    points = route(
      portPoint(from, size, fromPort),
      sideOf(fromPort),
      portPoint(to, size, toPort),
      sideOf(toPort),
    );
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (a.x !== b.x && a.y !== b.y) {
      err.fail(`edge "${edge.id}" segment ${i} is neither horizontal nor vertical`);
    }
  }
  if (!onBorder(points[0]!, boxes[edge.source]!)) {
    err.fail(`edge "${edge.id}" does not start on the border of "${edge.source}"`);
  }
  if (!onBorder(points.at(-1)!, boxes[edge.target]!)) {
    err.fail(`edge "${edge.id}" does not end on the border of "${edge.target}"`);
  }
  const result: MapEdge = {
    points,
    mark: spec?.mark ? toPoint(spec.mark) : halfway(points),
  };
  // A two-way edge has arrowheads on both ends, so each label says which way it runs.
  const [forward, back] = edge.both ? arrows(points) : [undefined, undefined];
  if (edge.label !== '') {
    const spot = spec?.label
      ? { point: toPoint(spec.label), anchor: spec.anchor ?? 'middle' }
      : defaultSpot(points, false);
    result.label = chipLabel(edge.label, spot.point, spot.anchor, undefined, forward);
  }
  if (edge.backLabel !== undefined) {
    const spot = spec?.back
      ? { point: toPoint(spec.back), anchor: spec.backAnchor ?? 'middle' }
      : defaultSpot(points, true);
    result.backLabel = chipLabel(edge.backLabel, spot.point, spot.anchor, undefined, back);
  }
  return result;
}

/** The arrows from source to target and back, along the larger of the route's two spans. */
function arrows(points: Point[]): [string, string] {
  const dx = points.at(-1)!.x - points[0]!.x;
  const dy = points.at(-1)!.y - points[0]!.y;
  if (Math.abs(dy) >= Math.abs(dx)) return dy > 0 ? ['↓', '↑'] : ['↑', '↓'];
  return dx > 0 ? ['→', '←'] : ['←', '→'];
}

function checkNodes(
  err: MapError,
  flow: DiagramFlow,
  map: FlowMap,
  boxes: Record<string, Box>,
  canvas: Box,
) {
  const ids = Object.keys(boxes);
  for (const part of flow.parts) {
    const box = boxes[part.id]!;
    if (!inside(box, canvas)) err.fail(`part "${part.id}" is outside the canvas`);
    const room = map.box.width - 2 * BOX_PAD;
    if (textWidth(part.label, MAP_TEXT.title) > room) {
      err.fail(`part "${part.id}" label "${part.label}" is wider than its box`);
    }
    if (part.tech !== undefined && textWidth(part.tech, MAP_TEXT.sub) > room) {
      err.fail(`part "${part.id}" sub-line "${part.tech}" is wider than its box`);
    }
    const band = map.bands.find((each) => each.lane === part.lane);
    if (band && !inside(box, band)) err.fail(`part "${part.id}" is outside its ${part.lane} band`);
    if (!band && map.bands.some((each) => overlaps(box, each))) {
      err.fail(`part "${part.id}" has lane "${part.lane}", which has no band, but sits in one`);
    }
  }
  ids.forEach((id, i) => {
    for (const other of ids.slice(i + 1)) {
      if (overlaps(boxes[id]!, boxes[other]!, BOX_GAP)) {
        err.fail(`parts "${id}" and "${other}" are closer than ${BOX_GAP}`);
      }
    }
  });
}

function checkRoutes(err: MapError, flow: DiagramFlow, map: FlowMap, boxes: Record<string, Box>) {
  const segments: Segment[] = [];
  for (const edge of flow.edges) {
    const { points } = map.edges[edge.id]!;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      for (const [id, box] of Object.entries(boxes)) {
        const own =
          (id === edge.source && i === 1) || (id === edge.target && i === points.length - 1);
        if (own) {
          // The end segment may touch its own box only at the end point.
          const inner = {
            x: box.x + 1,
            y: box.y + 1,
            width: box.width - 2,
            height: box.height - 2,
          };
          if (segmentEnters(a, b, inner)) err.fail(`edge "${edge.id}" runs through "${id}"`);
        } else if (segmentEnters(a, b, box)) {
          err.fail(`edge "${edge.id}" runs through "${id}"`);
        }
      }
      segments.push({ edge: edge.id, a, b });
    }
  }
  segments.forEach((s, i) => {
    for (const t of segments.slice(i + 1)) {
      if (s.edge !== t.edge && segmentsMeet(s, t)) {
        err.fail(`edges "${s.edge}" and "${t.edge}" cross or overlap`);
      }
    }
  });
}

/** Every label chip, by a name for error messages. */
function labelBoxes(flow: DiagramFlow, map: FlowMap, config: ProjectConfig): [string, Box][] {
  const found: [string, Box][] = [];
  for (const edge of flow.edges) {
    const resolved = map.edges[edge.id]!;
    if (resolved.label) found.push([`edge "${edge.id}" label`, chipBox(resolved.label)]);
    if (resolved.backLabel) {
      found.push([`edge "${edge.id}" back label`, chipBox(resolved.backLabel)]);
    }
  }
  for (const band of map.bands) {
    const text = config.lanes[band.lane]!.label;
    const label = chipLabel(
      text.toUpperCase(),
      { x: band.x + BAND_LABEL.x, y: band.y + BAND_LABEL.y },
      'start',
      MAP_TEXT.band,
    );
    found.push([`band "${band.lane}" label`, chipBox(label)]);
  }
  if (map.boundary) found.push(['boundary label', chipBox(map.boundary.label)]);
  for (const group of map.groups)
    found.push([`group "${group.group}" label`, chipBox(group.label)]);
  return found;
}

function checkLabels(
  err: MapError,
  flow: DiagramFlow,
  map: FlowMap,
  boxes: Record<string, Box>,
  config: ProjectConfig,
  canvas: Box,
) {
  const labels = labelBoxes(flow, map, config);
  labels.forEach(([name, box], i) => {
    if (!inside(box, canvas)) err.fail(`${name} is outside the canvas`);
    for (const [id, node] of Object.entries(boxes)) {
      if (overlaps(box, node)) err.fail(`${name} overlaps part "${id}"`);
    }
    for (const edge of flow.edges) {
      const { points } = map.edges[edge.id]!;
      for (let j = 1; j < points.length; j++) {
        if (segmentEnters(points[j - 1]!, points[j]!, box)) {
          err.fail(`edge "${edge.id}" runs through ${name}`);
        }
      }
    }
    for (const [other, otherBox] of labels.slice(i + 1)) {
      if (overlaps(box, otherBox)) err.fail(`${name} overlaps ${other}`);
    }
  });
  return labels;
}

/** Every path's badges stay clear of labels, other parts and each other. */
function checkMarks(
  err: MapError,
  flow: DiagramFlow,
  map: FlowMap,
  boxes: Record<string, Box>,
  labels: [string, Box][],
) {
  const byId = new Map(flow.steps.map((step) => [step.id, step]));
  const paths = flow.paths ?? [{ id: 'default', steps: flow.steps.map((step) => step.id) }];
  for (const path of paths) {
    // Only the fields `stepMarks` reads.
    const steps = path.steps.map((id) => {
      const step = byId.get(id)!;
      return { actors: step.parts, edges: step.edges } as unknown as Step;
    });
    const marks = stepMarks(steps, map).map((mark) => ({
      ...mark,
      box: badgeBox(mark.text, mark.point),
    }));
    marks.forEach((mark, i) => {
      const where = `path "${path.id}" badge "${mark.text}" (${mark.key})`;
      for (const [name, box] of labels) {
        if (overlaps(mark.box, box)) err.fail(`${where} overlaps ${name}`);
      }
      const onPart = mark.key.startsWith('part:') ? mark.key.slice(5) : undefined;
      for (const [id, box] of Object.entries(boxes)) {
        if (id !== onPart && overlaps(mark.box, box)) err.fail(`${where} overlaps part "${id}"`);
      }
      for (const other of marks.slice(i + 1)) {
        if (overlaps(mark.box, other.box)) err.fail(`${where} overlaps badge "${other.text}"`);
      }
    });
  }
}

function resolveGroups(
  err: MapError,
  spec: MapSpec,
  config: ProjectConfig,
  boxes: Record<string, Box>,
): FlowMap['groups'] {
  return spec.groups.map((group) => {
    const info = config.groups?.[group.group];
    if (!info) err.fail(`group "${group.group}" is not in project.yaml groups`);
    for (const id of group.parts) {
      if (!boxes[id]) err.fail(`group "${group.group}" lists unknown part "${id}"`);
    }
    const members = group.parts.map((id) => boxes[id]!);
    const x = Math.min(...members.map((b) => b.x)) - GROUP_PAD;
    const y = Math.min(...members.map((b) => b.y)) - GROUP_PAD;
    const width = Math.max(...members.map((b) => b.x + b.width)) - x + GROUP_PAD;
    const height = Math.max(...members.map((b) => b.y + b.height)) - y + GROUP_PAD;
    for (const [id, box] of Object.entries(boxes)) {
      if (!group.parts.includes(id) && overlaps(box, { x, y, width, height })) {
        err.fail(`group "${group.group}" outline overlaps part "${id}"`);
      }
    }
    const at = group.at ? toPoint(group.at) : { x: x + 6, y: y + height + 14 };
    const box = { group: group.group, x, y, width, height };
    // With a logo, the flow's label is a prefix to it ("incl."), and the logo replaces `short`.
    if (typeof info.logo === 'object') {
      const text = group.label ?? '';
      return { ...box, text, ...logoChip(text, info.logo, at) };
    }
    const text = group.label ?? info.short;
    return { ...box, text, label: chipLabel(text, at, 'start') };
  });
}

function resolveBands(err: MapError, flow: DiagramFlow, spec: MapSpec, config: ProjectConfig) {
  const bands: FlowMap['bands'] = [];
  for (const lane of Object.keys(config.lanes)) {
    const rect = spec.bands[lane];
    if (!rect) continue;
    if (!config.lanes[lane]!.widget) err.fail(`band "${lane}" is a lane without widget colors`);
    const [x, y, width, height] = rect;
    bands.push({ lane, x, y, width, height });
  }
  for (const lane of Object.keys(spec.bands)) {
    if (!(lane in config.lanes)) err.fail(`band "${lane}" is not a lane in project.yaml`);
  }
  if (flow.showLanes) {
    for (const part of flow.parts) {
      if (config.lanes[part.lane]?.widget && !spec.bands[part.lane]) {
        err.fail(`part "${part.id}" is in lane "${part.lane}", which has no band`);
      }
    }
  }
  return bands;
}

/** The line between the first two bands, when one sits above the other with a gap. */
function resolveBoundary(bands: FlowMap['bands'], config: ProjectConfig): FlowMap['boundary'] {
  const [top, bottom] = bands;
  if (!top || !bottom || !config.map) return undefined;
  const gap = bottom.y - (top.y + top.height);
  if (gap <= 0) return undefined;
  const y = top.y + top.height + gap / 2;
  const x1 = Math.min(top.x, bottom.x);
  const x2 = Math.max(top.x + top.width, bottom.x + bottom.width);
  return {
    y,
    x1,
    x2,
    label: chipLabel(config.map.boundary, { x: x1 + 8, y: y - 6 }, 'start'),
  };
}

/**
 * Resolve a flow's `map:` header into the positions the widget draws, and fail with the flow file
 * when two things would collide: boxes, a box and an edge, two edges, labels, step badges.
 */
export function resolveMap(flow: DiagramFlow, config: ProjectConfig): FlowMap {
  const err = new MapError(flow.file);
  const spec = flow.map;
  if (!spec) return err.fail('missing');
  if (!config.map) return err.fail('project.yaml has no map settings');
  const [boxW, boxH] = spec.box ?? config.map.box;
  const size = { width: boxW, height: boxH };
  const partIds = new Set(flow.parts.map((part) => part.id));
  for (const id of partIds) if (!spec.parts[id]) err.fail(`part "${id}" has no position`);
  for (const id of Object.keys(spec.parts)) {
    if (!partIds.has(id)) err.fail(`position for unlisted part "${id}"`);
  }
  const edgeIds = new Set(flow.edges.map((edge) => edge.id));
  for (const id of Object.keys(spec.edges)) {
    if (!edgeIds.has(id)) err.fail(`route for unknown edge "${id}"`);
  }
  const nodes: Record<string, Point> = {};
  const boxes: Record<string, Box> = {};
  for (const [id, [x, y]] of Object.entries(spec.parts)) {
    nodes[id] = { x, y };
    boxes[id] = { x: x - boxW / 2, y: y - boxH / 2, width: boxW, height: boxH };
  }
  const [width, height] = spec.size;
  const canvas = { x: 0, y: 0, width, height };
  const bands = resolveBands(err, flow, spec, config);
  const edges: Record<string, MapEdge> = {};
  for (const edge of flow.edges) {
    edges[edge.id] = resolveEdge(err, edge, spec.edges[edge.id], nodes, boxes, size);
  }
  const map: FlowMap = {
    width,
    height,
    box: size,
    nodes,
    edges,
    bands,
    groups: resolveGroups(err, spec, config, boxes),
  };
  const boundary = resolveBoundary(bands, config);
  if (boundary) map.boundary = boundary;
  checkNodes(err, flow, map, boxes, canvas);
  checkRoutes(err, flow, map, boxes);
  const labels = checkLabels(err, flow, map, boxes, config, canvas);
  checkMarks(err, flow, map, boxes, labels);
  return map;
}
