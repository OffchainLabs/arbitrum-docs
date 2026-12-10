import type { RefObject } from 'react';

import { THEME } from './flows.ts';

// THEME.focus, not the site focus ring, which has too little contrast on THEME.chip.
const FOCUS = 'focus-visible:outline-(--flow-focus)';

interface StepBarProps {
  index: number;
  count: number;
  barRef?: RefObject<HTMLElement | null>;
  onGo: (index: number) => void;
  // When set, Next stays active on the last step and calls this instead of stepping.
  onFinish?: () => void;
}

/**
 * Back and Next for the sub-steps of the detail dialog. Sticky in normal flow: it sits at the
 * canvas bottom, or at the screen bottom while the canvas bottom is below the fold. Back and Next
 * use aria-disabled, not disabled, so keyboard focus stays on them at the first and last step.
 */
export function StepBar({ index, count, barRef, onGo, onFinish }: StepBarProps) {
  const atEnd = index === count - 1;
  const button = 'rounded-md px-2 py-1 whitespace-nowrap aria-disabled:opacity-40 md:px-3';
  return (
    <nav
      ref={barRef}
      aria-label="Detail steps"
      className="sticky bottom-3 z-20 mx-auto mt-auto mb-3 flex items-center gap-0.5 rounded-lg p-1.5 text-sm md:gap-2"
      style={{
        background: THEME.chip,
        color: THEME.ink,
        fontFamily: THEME.font,
        border: `1px solid ${THEME.connector}`,
      }}
    >
      <button
        type="button"
        className={`${button} ${FOCUS}`}
        style={{ border: `1px solid ${THEME.connector}` }}
        aria-disabled={index === 0}
        aria-keyshortcuts="ArrowLeft"
        onClick={() => onGo(index - 1)}
      >
        ← Back
      </button>
      <span className="text-xs whitespace-nowrap md:px-1">
        Step {index + 1} of {count}
      </span>
      <button
        type="button"
        className={`${button} font-semibold ${FOCUS}`}
        style={{ border: `1px solid ${THEME.active}` }}
        data-step-next=""
        aria-disabled={atEnd && !onFinish}
        aria-keyshortcuts="ArrowRight"
        onClick={() => (atEnd && onFinish ? onFinish() : onGo(index + 1))}
      >
        Next →
      </button>
    </nav>
  );
}
