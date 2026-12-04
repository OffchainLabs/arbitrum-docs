const STEP_HASH_PATTERN = /^#(?:(.+)-)?step-(\d+)(-detail)?$/;
const ALL_HASH_PATTERN = /^#(.+)-all$/;

export interface PathCount {
  id: string;
  stepCount: number;
}

/**
 * A path and a step on it. `index` -1 is the whole flow: every step of the path lit at once.
 * `detail` is set while the step's detail dialog is open.
 */
export interface StepPosition {
  path: number;
  index: number;
  detail?: true;
}

export const WHOLE_FLOW = -1;

export function clampStep(index: number, stepCount: number): number {
  return Math.min(Math.max(index, 0), stepCount - 1);
}

/**
 * `#step-n` or `#<path>-step-n` for a step, with `-detail` after it for the step's detail dialog;
 * `#<path>-all` for the whole flow of a named path.
 */
export function parseStepHash(hash: string, paths: PathCount[]): StepPosition | null {
  const all = ALL_HASH_PATTERN.exec(hash);
  if (all !== null) {
    const path = paths.findIndex((candidate) => candidate.id === all[1]);
    return path === -1 ? null : { path, index: WHOLE_FLOW };
  }
  const match = STEP_HASH_PATTERN.exec(hash);
  if (match === null) return null;
  const path = paths.findIndex((candidate) => candidate.id === (match[1] ?? ''));
  const found = paths[path];
  if (found === undefined) return null;
  const index = clampStep(Number(match[2]) - 1, found.stepCount);
  return match[3] === undefined ? { path, index } : { path, index, detail: true };
}

/** The hash for a position. The whole flow of the first path has none: it is the default. */
export function stepHash(position: StepPosition, paths: PathCount[]): string {
  const id = paths[position.path]?.id ?? '';
  if (position.index === WHOLE_FLOW) return position.path === 0 || id === '' ? '' : `#${id}-all`;
  return `#${id === '' ? '' : `${id}-`}step-${position.index + 1}${position.detail ? '-detail' : ''}`;
}
