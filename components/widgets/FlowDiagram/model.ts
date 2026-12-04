export interface Actor {
  id: string;
  label: string;
  tech?: string;
  // A kind id and a lane id of `PROJECT`.
  kind: string;
  chain: string;
  // The page a hover card previews. `previewUrl` is the page's static preview JSON.
  docs?: { href: string; previewUrl: string };
  // Who runs the part, for the component card.
  runs?: string;
  // The component card: what the part does, and a few facts.
  card?: { body: string; facts: string[] };
  // Not needed for the chain to work: drawn dashed.
  optional?: boolean;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  // A two-way edge: arrowheads on both ends, and the label of the target-to-source direction.
  both?: boolean;
  backLabel?: string;
  // Drawn dashed: an optional connection.
  dashed?: boolean;
}

export interface CodeRef {
  repo: string;
  path: string;
  line?: number;
}

export interface Failure {
  symptoms: string;
  impact: string;
  recovery: string;
}

export interface Step {
  id: string;
  title: string;
  // One line for the step list.
  summary?: string;
  // How long the step takes, as chip text with optional {var:name} tokens.
  time?: string;
  text: string;
  actors: string[];
  edges: string[];
  flag?: string;
  code?: CodeRef;
  finality?: string;
  failure?: Failure;
  docs?: DocsLink;
  citations: CodeRef[];
  // Where the user's transaction is during this step; that lane's band is highlighted.
  txChain: string;
  // An inner flow the reader opens from this step, about `actor`.
  detail?: StepDetail;
}

export interface DocsLink {
  // Root-absolute, with an optional #fragment.
  href: string;
  label: string;
}

export interface FlowPath {
  id: string;
  label: string;
  // Step ids.
  steps: string[];
}

export interface ResolvedPath {
  id: string;
  label: string;
  steps: Step[];
}

export interface CardLabels {
  // The step caption's two tabs: the step text, and the failure paragraphs.
  overviewTab: string;
  failureTab: string;
  symptoms: string;
  impact: string;
  recovery: string;
  showFlag: boolean;
}

export interface LaneInfo {
  label: string;
  // The lane name in an actor's sub-line.
  short?: string | null;
  // Present when the lane is drawn as a band. Each pair is [inactive, active].
  widget?: { accent: string; fill: [string, string]; border: [string, string] };
}

export type KindShape = 'rounded' | 'pill' | 'double';

export interface KindInfo {
  label: string;
  widget: {
    fill: string;
    title: string;
    sub: string;
    // rounded: a rounded box; pill: fully rounded ends; double: a box with an inner border.
    shape: KindShape;
    offLane?: { lane: string; label: string };
  };
}

/** The labels and colors a project declares in `diagrams/project.yaml`. */
export interface Project {
  // In row order.
  lanes: Record<string, LaneInfo>;
  // Only the kinds with widget colors, in key order.
  kinds: Record<string, KindInfo>;
  finality: Record<string, { label: string; term?: string }>;
  // A code link base per repo, with {var:name} tokens.
  repos: Record<string, { code: string }>;
  card: CardLabels;
  // Who runs a group of parts, by group id: the legend text and the short label on the map. With
  // a logo, the map shows the logo in place of the short label.
  groups: Record<string, { label: string; short: string; logo?: MapLogo }>;
  // The map's fixed texts: the line between the bands, and the legend entry for optional parts.
  map: { boundary: string; optional: string };
}

/** The colors and font of `diagrams/theme.yaml`, shared by the widget and the static SVG. */
export interface Theme {
  gradient: string;
  connector: string;
  active: string;
  focus: string;
  chip: string;
  ink: string;
  badge: string;
  badgeText: string;
  font: string;
  dimmed: number;
}

export interface StepDetail {
  actor: string;
  flow: Flow;
  // The step id the reader lands on after the detail flow's last step. Default: the next step.
  next?: string;
}

export interface SceneStage {
  // One sentence that describes the picture, for a screen reader.
  alt: string;
  // Actor id to the ids of the chips it holds, in slot order.
  places: Record<string, string[]>;
  boosted?: string[];
}

/** A picture of chips that move between the flow's actors, one stage per step. */
export interface Scene {
  legend: string;
  // The badge text on a boosted chip.
  boost: string;
  // Chip id to the text on the chip.
  chips: Record<string, string>;
  // By step id, in step order.
  stages: Record<string, SceneStage>;
}

export interface Point {
  x: number;
  y: number;
}

export type Anchor = 'start' | 'middle' | 'end';

/** A text on a chip: `x`, `y` is the text anchor and baseline, `width` the chip width. */
export interface MapLabel {
  x: number;
  y: number;
  anchor: Anchor;
  width: number;
  // On a two-way edge, the arrow drawn before the text: the way that label's direction runs.
  arrow?: string;
}

export interface MapEdge {
  points: Point[];
  label?: MapLabel;
  backLabel?: MapLabel;
  // Where a step number badge sits: halfway along the route.
  mark: Point;
}

/** A one-colour logo, drawn in the theme ink: its viewBox size and its path data. */
export interface MapLogo {
  width: number;
  height: number;
  paths: string[];
}

export interface MapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A flow's fixed map, resolved by `pnpm diagrams:generate`: every part and edge in place. */
export interface FlowMap {
  width: number;
  height: number;
  // The size of every part box.
  box: { width: number; height: number };
  // Part id to the center of its box.
  nodes: Record<string, Point>;
  edges: Record<string, MapEdge>;
  // In project lane order. The label sits at the band's top left.
  bands: (MapBox & { lane: string })[];
  // The line between two bands, where parent chain transactions and reads cross.
  boundary?: { y: number; x1: number; x2: number; label: MapLabel };
  // A dashed outline around parts one operator runs.
  // With a logo, `text` is the flow's prefix (or empty) and `logo` is where the logo sits.
  groups: (MapBox & { group: string; label: MapLabel; text: string; logo?: MapBox })[];
}

export interface Flow {
  id: string;
  title: string;
  actors: Actor[];
  edges: FlowEdge[];
  steps: Step[];
  paths?: FlowPath[];
  card?: CardLabels;
  // Replaces the graph in the detail dialog.
  scene?: Scene;
  // Every flow the widget shows has one; a detail flow with a scene does not need one.
  map?: FlowMap;
}

export function flowPaths(flow: Flow): ResolvedPath[] {
  if (!flow.paths) return [{ id: '', label: flow.title, steps: flow.steps }];
  const byId = new Map(flow.steps.map((step) => [step.id, step]));
  return flow.paths.map((path) => {
    const steps: Step[] = [];
    for (const id of path.steps) {
      const step = byId.get(id);
      if (!step) {
        throw new Error(`Flow "${flow.id}" path "${path.id}" lists unknown step "${id}"`);
      }
      steps.push(step);
    }
    return { id: path.id, label: path.label, steps };
  });
}

export function codeRefs(flow: Flow): CodeRef[] {
  const seen = new Map<string, CodeRef>();
  const collect = (current: Flow) => {
    for (const step of current.steps) {
      for (const ref of [...(step.code ? [step.code] : []), ...step.citations]) {
        const key = `${ref.repo}:${ref.path}`;
        if (!seen.has(key)) seen.set(key, ref);
      }
      if (step.detail) collect(step.detail.flow);
    }
  };
  collect(flow);
  return [...seen.values()];
}

/** The key text of `kind`: `offLane.label` when a part of that kind is not on `offLane.lane`. */
export function kindKey(flow: Flow, id: string, kind: KindInfo): string {
  const { offLane } = kind.widget;
  if (!offLane) return kind.label;
  const parts = flow.actors.filter((actor) => actor.kind === id);
  return parts.every((actor) => actor.chain === offLane.lane) ? kind.label : offLane.label;
}
