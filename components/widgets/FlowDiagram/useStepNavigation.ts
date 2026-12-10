import { useEffect, useRef, useState } from 'react';

import {
  type PathCount,
  type StepPosition,
  WHOLE_FLOW,
  clampStep,
  parseStepHash,
  stepHash,
} from './navigation.ts';

// Clears the sticky site header, and the table of contents bar under it when Fumadocs shows one,
// plus 16px. Fumadocs sets `--fd-docs-row-3` to their total height: 56px at 1280px, 96px at 375px.
export const SITE_HEADER = 'calc(var(--fd-docs-row-3, 56px) + 16px)';

/** `SITE_HEADER` in pixels, read back from an element that uses it as its scroll margin. */
export function siteHeaderPx(element: HTMLElement): number {
  return parseFloat(getComputedStyle(element).scrollMarginTop);
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** 500ms moves, or none under `prefers-reduced-motion: reduce`. */
export function motionDuration(): number {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches ? 0 : 500;
}

/**
 * The current path and step, synced with the URL hash. The server and the first client render show
 * the whole flow of the first path; a step hash in the URL applies right after hydration. A hash
 * that is not a step hash (a heading link) keeps the current position. `detail` says the step's
 * detail dialog is open; any step or path change clears it. `paths` must be a stable array: it is
 * an effect dependency.
 */
export function useStepNavigation(paths: PathCount[]) {
  const [position, setPosition] = useState<StepPosition>({ path: 0, index: WHOLE_FLOW });
  const { path, index, detail } = position;
  const hashed = useRef<StepPosition | null>(null);

  // On a change only, so a heading hash on load stays in the URL. A ref of the last written
  // position, not a first-run flag, because Strict Mode runs the effect twice on mount.
  useEffect(() => {
    if (hashed.current === null) {
      hashed.current = { path, index, detail };
      return;
    }
    const was = hashed.current;
    if (was.path === path && was.index === index && was.detail === detail) return;
    hashed.current = { path, index, detail };
    const hash = stepHash({ path, index, detail }, paths);
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState(null, '', url);
  }, [path, index, detail, paths]);

  // After the effect above, so its first run records the initial position, not the hash's.
  useEffect(() => {
    const read = () => {
      const next = parseStepHash(window.location.hash, paths);
      if (next === null) return;
      hashed.current = next;
      setPosition(next);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [paths]);

  const selectPath = (next: number) => setPosition({ path: next, index: WHOLE_FLOW });
  const showAll = () => setPosition({ path, index: WHOLE_FLOW });
  // Clamped: at the first or last step, Back or Next does nothing.
  const goTo = (next: number) =>
    setPosition({ path, index: clampStep(next, paths[path]!.stepCount) });
  const openDetail = () => setPosition({ path, index, detail: true });
  const closeDetail = () => setPosition({ path, index });

  return { path, index, detail, goTo, selectPath, showAll, openDetail, closeDetail };
}
