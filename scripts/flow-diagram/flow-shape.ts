import assert from 'node:assert/strict';

import { type Flow, flowPaths } from '../../components/widgets/FlowDiagram/model.ts';

/** Asserts the structure every flow needs: unique ids, known actors and edges, step text. */
export function checkFlowShape(flow: Flow): void {
  const actorIds = flow.actors.map((a) => a.id);
  const edgeIds = flow.edges.map((e) => e.id);
  assert.equal(new Set(actorIds).size, actorIds.length, `${flow.id}: duplicate actor id`);
  assert.equal(new Set(edgeIds).size, edgeIds.length, `${flow.id}: duplicate edge id`);

  const actors = new Set(actorIds);
  const edges = new Set(edgeIds);
  for (const edge of flow.edges) {
    assert.ok(actors.has(edge.source), `${flow.id}: ${edge.id} source ${edge.source}`);
    assert.ok(actors.has(edge.target), `${flow.id}: ${edge.id} target ${edge.target}`);
  }

  const stepIds = flow.steps.map((s) => s.id);
  assert.equal(new Set(stepIds).size, stepIds.length, `${flow.id}: duplicate step id`);
  for (const step of flow.steps) {
    assert.match(step.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(step.text.trim(), `${flow.id}: ${step.id} text`);
    for (const id of step.actors) assert.ok(actors.has(id), `${flow.id}: ${step.id} actor ${id}`);
    for (const id of step.edges) assert.ok(edges.has(id), `${flow.id}: ${step.id} edge ${id}`);
  }
  if (flow.scene) {
    assert.deepEqual(Object.keys(flow.scene.stages), stepIds, `${flow.id}: scene stages`);
    for (const [id, stage] of Object.entries(flow.scene.stages)) {
      for (const place of Object.keys(stage.places)) {
        assert.ok(actors.has(place), `${flow.id}: scene stage ${id} place ${place}`);
      }
    }
  }
  const edgesById = new Map(flow.edges.map((edge) => [edge.id, edge]));
  for (const path of flowPaths(flow)) {
    const pathActors = new Set(path.steps.flatMap((step) => step.actors));
    for (const step of path.steps) {
      for (const id of step.edges) {
        const edge = edgesById.get(id)!;
        for (const end of [edge.source, edge.target]) {
          const where = `${flow.id} path "${path.id}" step ${step.id}`;
          assert.ok(
            pathActors.has(end),
            `${where}: edge "${id}" end "${end}" is in no step of the path`,
          );
        }
      }
    }
  }
}
