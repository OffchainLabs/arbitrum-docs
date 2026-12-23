import { badgeText, nodeMark } from './mapMetrics.ts';
import type { FlowMap, Point, Step } from './model.ts';

/** One step badge on the map: every step of the path that uses one edge, or one part. */
export interface StepMark {
  // `edge:<id>` or `part:<id>`.
  key: string;
  // 0-based step indexes, in step order.
  steps: number[];
  text: string;
  point: Point;
}

/**
 * The badges of one path: one per edge its steps light, listing every step that uses it, and one
 * on the first part of each step that lights no edge. So every step number shows on the map.
 */
export function stepMarks(steps: readonly Step[], map: FlowMap): StepMark[] {
  const found = new Map<string, { steps: number[]; point: Point }>();
  const add = (key: string, index: number, point: Point) => {
    const entry = found.get(key) ?? { steps: [], point };
    if (!entry.steps.includes(index)) entry.steps.push(index);
    found.set(key, entry);
  };
  steps.forEach((step, index) => {
    if (step.edges.length > 0) {
      for (const id of step.edges) add(`edge:${id}`, index, map.edges[id]!.mark);
      return;
    }
    const part = step.actors[0];
    if (part === undefined) return;
    add(`part:${part}`, index, nodeMark(map.nodes[part]!, map.box));
  });
  return [...found].map(([key, { steps: indexes, point }]) => ({
    key,
    steps: indexes,
    text: badgeText(indexes.map((index) => index + 1)),
    point,
  }));
}
