import type { ReactNode } from 'react';

import { vars } from '@/content/vars';

import { StepCard } from './StepCard.tsx';
import { PROJECT } from './flows.ts';
import type { CardLabels, ResolvedPath, Step } from './model.ts';
import { WHOLE_FLOW } from './navigation.ts';
import { fillVars } from './text.ts';

const BUTTON =
  'rounded-md border border-fd-border px-2 py-1 text-xs whitespace-nowrap @min-[480px]:px-2.5 @min-[480px]:text-sm hover:border-fd-primary aria-disabled:opacity-40 aria-disabled:hover:border-fd-border';

interface StepStripProps {
  path: ResolvedPath;
  index: number;
  labels: CardLabels;
  onGo: (index: number) => void;
  onShowAll: () => void;
  // The "look inside" button for a step with a detail flow.
  onOpenDetail: (step: Step) => void;
  // Back and Next as buttons here. On the page they are arrows on the sides of the map instead.
  stepButtons: boolean;
  // In full screen, the step list, under the step text in the same scroll area.
  children?: ReactNode;
  // The step's finality badge. Off in full screen, where the finality track is in the same panel.
  finality?: boolean;
}

/** The path's finality levels in step order, and the index of the last one this step reaches. */
function finalityTrack(steps: readonly Step[], index: number) {
  const levels = [...new Set(steps.flatMap((step) => (step.finality ? [step.finality] : [])))];
  const reached = steps
    .slice(0, index + 1)
    .flatMap((step) => (step.finality ? [step.finality] : []))
    .at(-1);
  return { levels, reached: reached === undefined ? -1 : levels.indexOf(reached) };
}

function FinalityTrack({ steps, index }: { steps: readonly Step[]; index: number }) {
  const { levels, reached } = finalityTrack(steps, index);
  if (levels.length === 0) return null;
  const whole = index === WHOLE_FLOW;
  return (
    <ol aria-label="Finality" className="flex flex-wrap items-center gap-1 text-xs">
      <li className="mr-0.5 text-fd-muted-foreground">Finality:</li>
      {levels.map((level, i) => {
        const { label, term } = PROJECT.finality[level]!;
        const done = !whole && i <= reached;
        const chip = (
          <>
            {done && <span aria-hidden="true">✓ </span>}
            {label}
            {!whole && <span className="sr-only">{done ? ' (reached)' : ' (not yet)'}</span>}
          </>
        );
        const className = [
          'inline-block rounded-full px-2 py-0.5 font-medium',
          done || whole
            ? 'bg-fd-primary/15 text-fd-primary'
            : 'border border-dashed border-fd-border text-fd-muted-foreground',
        ].join(' ');
        return (
          <li
            key={level}
            className="flex items-center gap-1"
            aria-current={!whole && i === reached ? 'step' : undefined}
          >
            {i > 0 && (
              <span aria-hidden="true" className="text-fd-muted-foreground">
                ›
              </span>
            )}
            {term === undefined ? (
              <span className={className}>{chip}</span>
            ) : (
              <a className={`${className} underline`} href={`/glossary#${term}`}>
                {chip}
              </a>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function TimeChip({ time }: { time: string }) {
  return (
    <span className="ml-1 inline-block rounded bg-fd-muted px-1.5 py-px font-mono text-[11px] whitespace-nowrap text-fd-muted-foreground">
      {fillVars(time, vars)}
    </span>
  );
}

/**
 * The step counter, Whole flow and the current step's full text, under the map and its key. It
 * never covers the map: on a short screen the reader scrolls down to it. Beside the map and in full
 * screen (app/global.css), its text scrolls inside it.
 */
export function StepStrip({
  path,
  index,
  labels,
  onGo,
  onShowAll,
  onOpenDetail,
  stepButtons,
  children,
  finality = true,
}: StepStripProps) {
  const count = path.steps.length;
  const whole = index === WHOLE_FLOW;
  const step = whole ? undefined : path.steps[index];

  return (
    <section
      aria-label="Current step"
      className="grid min-w-0 content-start gap-2 rounded-lg border border-fd-border bg-fd-background p-2.5"
      data-step-panel=""
    >
      <nav aria-label="Steps" className="flex flex-wrap items-center gap-1.5 @min-[480px]:gap-2">
        <span
          className="mr-auto text-xs tracking-wide whitespace-nowrap text-fd-muted-foreground uppercase"
          aria-live="polite"
        >
          {whole ? `Whole flow · ${count} steps` : `Step ${index + 1} of ${count}`}
        </span>
        <button
          type="button"
          className={BUTTON}
          data-step-whole=""
          aria-disabled={whole}
          onClick={onShowAll}
        >
          Whole flow
        </button>
        {stepButtons && (
          <>
            <button
              type="button"
              className={BUTTON}
              data-step-back=""
              aria-disabled={whole || index === 0}
              aria-keyshortcuts="ArrowLeft"
              onClick={() => !whole && onGo(index - 1)}
            >
              ← Back
            </button>
            <button
              type="button"
              className={`${BUTTON} font-semibold`}
              data-step-next=""
              aria-disabled={index === count - 1}
              aria-keyshortcuts="ArrowRight"
              onClick={() => onGo(whole ? 0 : index + 1)}
            >
              Next →
            </button>
          </>
        )}
      </nav>
      <div className="overflow-y-auto pr-1" data-step-detail="">
        {step ? (
          <>
            <p className="text-base font-semibold">
              {index + 1}. <span data-step-title="">{step.title}</span>
              {step.time && <TimeChip time={step.time} />}
            </p>
            <div className="mt-1">
              <StepCard step={step} labels={labels} title={false} finality={finality} />
            </div>
            {step.detail && (
              <button
                type="button"
                onClick={() => onOpenDetail(step)}
                className="mt-3 rounded-md bg-fd-primary px-3 py-1 text-sm font-medium text-fd-primary-foreground"
              >
                Look inside: {step.detail.flow.title} ›
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-fd-muted-foreground">
            Every step of this path is lit on the map. Press Next to walk through it, or pick a step
            below. Select any part of the map to see what it does.
          </p>
        )}
        {children && (
          <div className="mt-4 grid gap-2 border-t border-fd-border pt-3">
            <h3 className="m-0 text-xs font-normal tracking-wide text-fd-muted-foreground uppercase">
              All steps
            </h3>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Full screen only: the current step's one-line summary in a row above the map, where the reader
 * is looking. It repeats the panel, so screen readers skip it.
 */
export function StepCaption({ path, index }: { path: ResolvedPath; index: number }) {
  const step = index === WHOLE_FLOW ? undefined : path.steps[index];
  return (
    <div
      aria-hidden="true"
      className="flex min-w-0 items-start gap-2.5 rounded-lg border border-fd-border bg-fd-card px-3 py-2 text-[15px] leading-snug"
      data-step-caption=""
    >
      <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-fd-primary px-1.5 font-mono text-xs text-fd-primary-foreground">
        {step ? index + 1 : 'All'}
      </span>
      <p className="m-0 min-w-0 pt-0.5">
        {step ? (
          <>
            {step.summary ?? step.title}
            {step.time && <TimeChip time={step.time} />}
          </>
        ) : (
          `${path.label}: every step is lit. Press Next to walk through it.`
        )}
      </p>
    </div>
  );
}

/** Every step of the path as one line, with the finality levels it reaches. */
export function StepList({
  path,
  index,
  onGo,
}: {
  path: ResolvedPath;
  index: number;
  onGo: (index: number) => void;
}) {
  return (
    <div className="grid content-start gap-2" data-step-steps="">
      <FinalityTrack steps={path.steps} index={index} />
      <ol
        className="grid gap-0.5 @min-[720px]:block @min-[720px]:columns-2 @min-[720px]:gap-x-4"
        aria-label={`${path.label}: steps`}
        data-step-list=""
      >
        {path.steps.map((each, i) => {
          const current = i === index;
          return (
            <li key={each.id} className="break-inside-avoid">
              <button
                type="button"
                aria-current={current ? 'step' : undefined}
                onClick={() => onGo(i)}
                className={[
                  'grid w-full grid-cols-[22px_minmax(0,1fr)] gap-2 rounded-md p-1.5 text-left text-sm',
                  current ? 'bg-fd-primary/10' : 'hover:bg-fd-accent',
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'grid size-[22px] place-items-center rounded-full border font-mono text-xs',
                    current
                      ? 'border-fd-primary bg-fd-primary text-fd-primary-foreground'
                      : 'border-fd-border text-fd-muted-foreground',
                  ].join(' ')}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="sr-only">
                    Step {i + 1}: {each.title}.{' '}
                  </span>
                  {each.summary ?? each.title}
                  {each.time && <TimeChip time={each.time} />}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
