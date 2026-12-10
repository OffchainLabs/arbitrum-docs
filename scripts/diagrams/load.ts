import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import type { MapLogo, Scene, Theme } from '../../components/widgets/FlowDiagram/model.ts';
import { type FlowHeader, parseFlowHeader, parseSteps } from './parse-flow.ts';
import { YamlSource, parseParts, parseProjectConfig, parseTheme } from './schema.ts';
import type { DiagramFlow, DiagramStep, LoadedProject, Part, ProjectConfig } from './types.ts';

function resolveFlow(header: FlowHeader, parts: Map<string, Part>): DiagramFlow {
  const { source } = header;
  const listed = new Map<string, Part>();
  for (const ref of header.partRefs) {
    if (listed.has(ref.id)) {
      throw new Error(`${header.file}:${ref.line}: part "${ref.id}" is listed twice`);
    }
    const base = parts.get(ref.id);
    if (!base) throw new Error(`${header.file}:${ref.line}: unknown part "${ref.id}"`);
    const part = { ...base };
    if (ref.label !== undefined) part.label = ref.label;
    if (ref.tech === null) delete part.tech;
    else if (ref.tech !== undefined) part.tech = ref.tech;
    listed.set(ref.id, part);
  }
  for (const edge of header.edges) {
    for (const end of [edge.source, edge.target]) {
      if (!listed.has(end)) {
        throw new Error(
          `${header.file}:${edge.line}: edge "${edge.id}" uses "${end}", ` +
            'which the flow does not list in parts',
        );
      }
    }
  }
  for (const id of Object.keys(header.static ?? {})) {
    if (!listed.has(id)) source.fail(['static', id], `static position for unlisted part "${id}"`);
  }
  const flow: DiagramFlow = {
    id: header.id,
    title: header.title,
    showLanes: header.showLanes,
    parts: [...listed.values()],
    edges: header.edges.map(({ line: _line, ...edge }) => edge),
    steps: [],
    file: header.file,
  };
  if (header.widget !== undefined) flow.widget = header.widget;
  if (header.paths) flow.paths = header.paths;
  if (header.card) flow.card = header.card;
  if (header.static) flow.static = header.static;
  if (header.svg !== undefined) flow.svg = header.svg;
  if (header.alt !== undefined) flow.alt = header.alt;
  if (header.map) flow.map = header.map;
  return flow;
}

async function readYaml(dir: string, name: string): Promise<YamlSource> {
  const file = path.join(dir, name);
  return new YamlSource(file, await readFile(file, 'utf8'));
}

function checkPaths(header: FlowHeader, flow: DiagramFlow): void {
  const stepIds = new Set(flow.steps.map((step) => step.id));
  header.paths?.forEach((flowPath, i) => {
    const seen = new Set<string>();
    flowPath.steps.forEach((id, j) => {
      const where = (message: string) =>
        header.source.fail(['paths', i, 'steps', j], `path "${flowPath.id}" ${message}`);
      if (!stepIds.has(id)) where(`lists unknown step "${id}"`);
      if (seen.has(id)) where(`lists step "${id}" twice`);
      seen.add(id);
    });
  });
}

/** The scene with one stage per step, in step order, and every chip once in each stage. */
function resolveScene(header: FlowHeader, flow: DiagramFlow): Scene {
  const { source } = header;
  const { stages, ...scene } = header.scene!;
  const partIds = new Set(flow.parts.map((part) => part.id));
  const stepIds = new Set(flow.steps.map((step) => step.id));
  for (const [id, stage] of Object.entries(stages)) {
    const at = ['scene', 'stages', id];
    const fail = (message: string) => source.fail(at, `scene stage "${id}" ${message}`);
    if (!stepIds.has(id)) fail('is not a step of the flow');
    const placed = new Set<string>();
    for (const [part, chips] of Object.entries(stage.places)) {
      if (!partIds.has(part)) fail(`places chips in "${part}", which is not in the flow's parts`);
      for (const chip of chips) {
        if (!(chip in scene.chips)) fail(`places unknown chip "${chip}"`);
        if (placed.has(chip)) fail(`places chip "${chip}" twice`);
        placed.add(chip);
      }
    }
    for (const chip of Object.keys(scene.chips)) {
      if (!placed.has(chip)) fail(`does not place chip "${chip}"`);
    }
    for (const chip of stage.boosted ?? []) {
      if (!(chip in scene.chips)) fail(`boosts unknown chip "${chip}"`);
    }
  }
  const ordered: Scene['stages'] = {};
  for (const step of flow.steps) {
    const stage = stages[step.id];
    if (!stage) source.fail(['scene', 'stages'], `step "${step.id}" has no scene stage`);
    const { boosted, ...rest } = stage;
    ordered[step.id] = boosted === undefined ? rest : { ...rest, boosted };
  }
  return { ...scene, stages: ordered };
}

type DetailLines = Map<string, Map<string, number>>;

/** `detail.next` names a step of the flow that comes after the detail step on every path. */
function checkDetailNext(flow: DiagramFlow, step: DiagramStep, at: string): void {
  const next = step.detail!.next!;
  if (!flow.steps.some((other) => other.id === next)) {
    throw new Error(
      `${at}: step "${step.id}" detail next step "${next}" is not a step of the flow`,
    );
  }
  const paths = flow.paths ?? [{ id: 'default', steps: flow.steps.map((other) => other.id) }];
  for (const path of paths) {
    const from = path.steps.indexOf(step.id);
    if (from !== -1 && path.steps.indexOf(next) <= from) {
      throw new Error(
        `${at}: step "${step.id}" detail next step "${next}" does not come after it in path "${path.id}"`,
      );
    }
  }
}

function checkDetails(flows: Map<string, DiagramFlow>, lines: DetailLines): void {
  const targets = new Map<string, { step: DiagramStep; line: number }[]>();
  for (const flow of flows.values()) {
    const found: { step: DiagramStep; line: number }[] = [];
    for (const step of flow.steps) {
      if (!step.detail) continue;
      const line = lines.get(flow.id)!.get(step.id)!;
      if (!flows.has(step.detail.flow)) {
        throw new Error(
          `${flow.file}:${line}: step "${step.id}" detail flow "${step.detail.flow}" not found`,
        );
      }
      if (step.detail.next) checkDetailNext(flow, step, `${flow.file}:${line}`);
      found.push({ step, line });
    }
    targets.set(flow.id, found);
  }
  const visit = (id: string, stack: string[]): void => {
    for (const { step, line } of targets.get(id)!) {
      const next = step.detail!.flow;
      const at = stack.indexOf(next);
      if (at !== -1) {
        const cycle = [...stack.slice(at), next].map((f) => `${f}.md`).join(' -> ');
        throw new Error(`${flows.get(id)!.file}:${line}: detail cycle: ${cycle}`);
      }
      visit(next, [...stack, next]);
    }
  };
  for (const id of flows.keys()) visit(id, [id]);
}

function stepContext(flow: DiagramFlow, config: ProjectConfig) {
  return {
    config,
    partIds: new Set(flow.parts.map((p) => p.id)),
    edgeIds: new Set(flow.edges.map((e) => e.id)),
  };
}

/** Load `theme.yaml` under `dir`: the colors and font the widget and the static SVG share. */
export async function loadTheme(dir: string): Promise<Theme> {
  return parseTheme(await readYaml(dir, 'theme.yaml'));
}

/**
 * Read a one-colour SVG logo under `dir`: its viewBox size and the `d` of each path. The widget
 * draws the paths itself, in the theme ink, so any fill or class in the file is dropped.
 */
export async function loadLogo(dir: string, file: string): Promise<MapLogo> {
  const where = `diagrams/${file}`;
  const source = await readFile(path.join(dir, file), 'utf8');
  const box = /viewBox="\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*"/.exec(source);
  if (!box) throw new Error(`${where}: the logo needs a viewBox="0 0 <width> <height>"`);
  const paths = [...source.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map((match) => match[1]!);
  if (paths.length === 0) throw new Error(`${where}: the logo has no <path d="...">`);
  if (/<(?!\/?(?:svg|path)\b|\?xml|!--)/.test(source)) {
    throw new Error(`${where}: a logo holds only <svg> and <path> elements`);
  }
  return { width: Number(box[1]), height: Number(box[2]), paths };
}

/** Load `project.yaml`, `parts.yaml` and every `flows/*.md` file under `dir`. */
export async function loadProject(dir: string): Promise<LoadedProject> {
  const config = parseProjectConfig(await readYaml(dir, 'project.yaml'));
  for (const group of Object.values(config.groups ?? {})) {
    if (typeof group.logo === 'string') group.logo = await loadLogo(dir, group.logo);
  }
  const parts = parseParts(await readYaml(dir, 'parts.yaml'), config);
  const flowsDir = path.join(dir, 'flows');
  const names = (await readdir(flowsDir)).filter((n) => n.endsWith('.md')).sort();
  const flows = new Map<string, DiagramFlow>();
  const detailLines: DetailLines = new Map();
  for (const name of names) {
    const file = path.join(flowsDir, name);
    const source = await readFile(file, 'utf8');
    const header = parseFlowHeader(file, source);
    const flow = resolveFlow(header, parts);
    const parsed = parseSteps(file, source, stepContext(flow, config));
    flow.steps = parsed.steps;
    checkPaths(header, flow);
    if (header.scene) flow.scene = resolveScene(header, flow);
    detailLines.set(flow.id, parsed.detailLines);
    flows.set(flow.id, flow);
  }
  checkDetails(flows, detailLines);
  return { config, parts, flows };
}
