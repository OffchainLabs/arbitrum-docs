import type { MapLogo, Scene } from '../../components/widgets/FlowDiagram/model.ts';

/** A part shared by every flow: a box on the diagram. */
export interface Part {
  id: string;
  label: string;
  tech?: string;
  kind: string;
  lane: string;
  // A docs page path, such as /get-started. The component card links it.
  docs?: string;
  // Who runs the part, for the component card.
  runs?: string;
  // The component card: what the part does, and a few facts.
  card?: { body: string; facts: string[] };
  // Not needed for the chain to work: drawn dashed.
  optional?: boolean;
}

export type EdgeStyle = 'solid' | 'dashed' | 'dotted';

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  // A `<->` edge may name its target-to-source direction with a second label.
  backLabel?: string;
  both: boolean;
  style: EdgeStyle;
}

export interface CodeRef {
  repo: string;
  path: string;
  line?: number;
}

export interface StepFailure {
  symptoms: string;
  impact: string;
  recovery: string;
}

/** One step of a flow, read from a `## Title {#id}` section. */
export interface DiagramStep {
  id: string;
  title: string;
  summary?: string;
  time?: string;
  text: string;
  parts: string[];
  edges: string[];
  flag?: string;
  code?: CodeRef;
  cites: CodeRef[];
  finality?: string;
  lane: string;
  docs?: { href: string; label: string };
  failure?: StepFailure;
  // `next`: the step the reader lands on after the detail flow's last step. Default: the next step.
  detail?: { part: string; flow: string; next?: string };
}

export type Side = 'n' | 'e' | 's' | 'w';

/** Where an edge leaves or enters a box: a side, and an offset along it from the side's center. */
export type Port = Side | [Side, number];

/** How the map draws one edge. Without `points`, the edge runs between the two ports. */
export interface MapEdgeSpec {
  from?: Port;
  to?: Port;
  // The full route, first point on the source box, last on the target box. Segments are
  // horizontal or vertical.
  points?: [number, number][];
  // The label's text anchor and baseline, and its anchor. Default: by the longest segment.
  label?: [number, number];
  anchor?: 'start' | 'middle' | 'end';
  back?: [number, number];
  backAnchor?: 'start' | 'middle' | 'end';
  // The step badge. Default: halfway along the route.
  mark?: [number, number];
}

/** A flow's `map:` header: the fixed positions the widget draws. */
export interface MapSpec {
  size: [number, number];
  box?: [number, number];
  // Lane id to [x, y, width, height].
  bands: Record<string, [number, number, number, number]>;
  // Part id to the center of its box.
  parts: Record<string, [number, number]>;
  edges: Record<string, MapEdgeSpec>;
  groups: { group: string; parts: string[]; label?: string; at?: [number, number] }[];
}

export interface FlowPath {
  id: string;
  label: string;
  steps: string[];
}

export interface DiagramFlow {
  id: string;
  widget?: string;
  title: string;
  showLanes: boolean;
  parts: Part[];
  edges: DiagramEdge[];
  steps: DiagramStep[];
  paths?: FlowPath[];
  card?: Record<string, string | boolean>;
  static?: Record<string, [number, number]>;
  /** Output file name, without `.svg`, of the static SVG. */
  svg?: string;
  alt?: string;
  scene?: Scene;
  map?: MapSpec;
  file: string;
}

export interface ProjectConfig {
  lanes: Record<
    string,
    {
      label: string;
      short?: string | null;
      svg?: { fill: string; stroke: string; label?: string };
      widget?: { accent: string; fill: [string, string]; border: [string, string] };
    }
  >;
  kinds: Record<
    string,
    {
      label: string;
      svg: { fill: string; title: string; sub: string; stroke?: string; key?: string };
      widget?: {
        fill: string;
        title: string;
        sub: string;
        shape: 'rounded' | 'pill' | 'double';
        offLane?: { lane: string; label: string };
      };
    }
  >;
  repos: Record<string, { url: string; code?: string }>;
  finality?: Record<string, { label: string; term?: string }>;
  card?: {
    overviewTab: string;
    failureTab: string;
    symptoms: string;
    impact: string;
    recovery: string;
    showFlag: boolean;
  };
  // `logo` is a path under diagrams/ in project.yaml; loadProject replaces it with the parsed
  // drawing.
  groups?: Record<string, { label: string; short: string; logo?: string | MapLogo }>;
  map?: { box: [number, number]; boundary: string; optional: string };
  svg: {
    canvas: [number, number];
    cols: number[];
    rows: number[];
    box: [number, number];
    scale: number;
    offset: [number, number];
    background?: string;
    /** A canvas area no box may overlap, in final SVG units. */
    reserve?: { x: [number, number]; y: [number, number] };
  };
}

export interface LoadedProject {
  config: ProjectConfig;
  parts: Map<string, Part>;
  flows: Map<string, DiagramFlow>;
}
