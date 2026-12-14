import { badgeBox, chipBox } from './mapMetrics.ts';
import type { StepMark } from './marks.ts';
import type { FlowMap, MapBox, Point, Step } from './model.ts';

/** Where the map looks: the map point at the view's top left corner, and the scale. */
export interface MapView {
  x: number;
  y: number;
  scale: number;
}

export const WHOLE_MAP: MapView = { x: 0, y: 0, scale: 1 };

// Past this the 14-unit part titles look blown up next to the page text.
export const MAX_ZOOM = 1.8;
// Room around the step's parts, in map units, so outlines and arrowheads clear the view's edge.
export const ZOOM_MARGIN = 40;

function union(boxes: MapBox[]): MapBox | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

const pointBox = ({ x, y }: Point): MapBox => ({ x, y, width: 0, height: 0 });

/** The box around parts `ids`, or null when there are none. */
export function partsBox(ids: Iterable<string>, map: FlowMap): MapBox | null {
  const boxes: MapBox[] = [];
  for (const id of ids) {
    const center = map.nodes[id];
    if (!center) continue;
    boxes.push({
      x: center.x - map.box.width / 2,
      y: center.y - map.box.height / 2,
      width: map.box.width,
      height: map.box.height,
    });
  }
  return union(boxes);
}

/**
 * The map area one step uses: its parts, the routes and labels of its edges, and its badge. Null
 * when the step uses nothing on the map.
 */
export function stepFocus(
  step: Step,
  index: number,
  map: FlowMap,
  marks: readonly StepMark[],
): MapBox | null {
  const parts = partsBox(step.actors, map);
  const boxes: MapBox[] = parts ? [parts] : [];
  for (const id of step.edges) {
    const edge = map.edges[id];
    if (!edge) continue;
    boxes.push(...edge.points.map(pointBox));
    if (edge.label) boxes.push(chipBox(edge.label));
    if (edge.backLabel) boxes.push(chipBox(edge.backLabel));
  }
  for (const mark of marks) {
    if (mark.steps.includes(index)) boxes.push(badgeBox(mark.text, mark.point));
  }
  return union(boxes);
}

/**
 * The view that frames `focus` plus the margin, at most `MAX_ZOOM` and never below 1. The view
 * keeps the map's aspect ratio and stays inside the map, so it never shows space past its edges.
 * `visible` is the share of the map's width its frame shows: under 1 when the frame scrolls
 * sideways (a phone). The focus then fits that share, so a phone, which already shows the map at
 * its floor width, barely zooms, and the frame's sideways scroll brings the parts into view.
 */
export function zoomView(map: FlowMap, focus: MapBox | null, visible = 1): MapView {
  if (!focus) return WHOLE_MAP;
  const width = focus.width + 2 * ZOOM_MARGIN;
  const height = focus.height + 2 * ZOOM_MARGIN;
  const fit = Math.min(MAX_ZOOM, (map.width * Math.min(visible, 1)) / width, map.height / height);
  const scale = Math.max(1, fit);
  if (scale === 1) return WHOLE_MAP;
  const viewWidth = map.width / scale;
  const viewHeight = map.height / scale;
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
  return {
    x: clamp(focus.x + focus.width / 2 - viewWidth / 2, map.width - viewWidth),
    y: clamp(focus.y + focus.height / 2 - viewHeight / 2, map.height - viewHeight),
    scale,
  };
}

/** Where map point `point` shows under `view`, in map units of the unzoomed map. */
export function toView(view: MapView, point: Point): Point {
  return { x: (point.x - view.x) * view.scale, y: (point.y - view.y) * view.scale };
}

/** The SVG transform that draws the map under `view`, for a CSS `transform` in map units. */
export function viewTransform(view: MapView): string {
  return `scale(${view.scale}) translate(${-view.x}px, ${-view.y}px)`;
}
