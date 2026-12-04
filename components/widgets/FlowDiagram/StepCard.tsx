import type { KeyboardEvent, ReactNode } from 'react';
import { useId, useRef, useState } from 'react';

import { vars } from '@/content/vars';

import { PROJECT } from './flows.ts';
import { codeUrl } from './links.ts';
import type { CardLabels, Step } from './model.ts';
import { fillVars } from './text.ts';

const BADGE_CLASS =
  'mb-2 inline-block rounded-full bg-fd-primary/15 px-2 py-0.5 text-xs font-medium text-fd-primary';
const CODE_CLASS = 'rounded bg-fd-muted px-1 py-px font-mono text-[0.9em] break-words';
const INLINE_CODE = /`([^`]+)`/g;
// Underlined tabs on a rule, the pattern readers know as tabs: pills read as tags.
const TAB_CLASS = '-mb-px border-b-2 px-0.5 pb-1 text-sm font-medium';
const TAB_IDLE =
  'border-transparent text-fd-muted-foreground hover:border-fd-border hover:text-fd-foreground';
const TAB_SELECTED = 'border-fd-primary text-fd-foreground';

/**
 * Flow text with each `backticked` span as code: a method, parameter, event, flag or value a reader
 * would type. A lone backtick stays as text.
 */
export function withCode(text: string): ReactNode[] {
  return text.split(INLINE_CODE).map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className={CODE_CLASS}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}

interface StepCardProps {
  step: Step;
  labels: CardLabels;
  // Off in the step panel, where the step list above already names the step.
  title?: boolean;
  // Off in the full screen panel, where the finality track shows the level.
  finality?: boolean;
}

type Tab = 'overview' | 'failure';

/**
 * The step's finality, title and text, then a footer with the docs link, the code link and the
 * flag. A step with failure text gets two tabs over the text: what happens, and what happens when
 * it fails.
 */
export function StepCard({ step, labels, title = true, finality = true }: StepCardProps) {
  const id = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ overview: null, failure: null });
  // Kept across steps, so a reader can walk the failure modes. A step without one shows its text.
  const [selected, setSelected] = useState<Tab>('overview');
  const tab: Tab = step.failure ? selected : 'overview';
  const showFlag = labels.showFlag && step.flag !== undefined;
  const tabs: [Tab, string][] = [
    ['overview', labels.overviewTab],
    ['failure', labels.failureTab],
  ];

  // Stops the keys it uses, so the arrow keys do not also step the diagram.
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const next: Tab = ['ArrowLeft', 'Home'].includes(event.key) ? 'overview' : 'failure';
    setSelected(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="text-sm">
      {finality && step.finality && <FinalityBadge finality={step.finality} />}
      {title && <h3 className="text-base font-semibold">{step.title}</h3>}
      {step.failure && (
        <div
          role="tablist"
          aria-label={`${step.title}: details`}
          onKeyDown={onTabKeyDown}
          className="mt-1 mb-2 flex gap-4 border-b border-fd-border"
        >
          {tabs.map(([key, label]) => (
            <button
              key={key}
              ref={(element) => {
                tabRefs.current[key] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-${key}-tab`}
              aria-controls={`${id}-panel`}
              aria-selected={tab === key}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => setSelected(key)}
              className={`${TAB_CLASS} ${tab === key ? TAB_SELECTED : TAB_IDLE}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div
        id={`${id}-panel`}
        role={step.failure ? 'tabpanel' : undefined}
        aria-labelledby={step.failure ? `${id}-${tab}-tab` : undefined}
        className="grid gap-2"
      >
        {tab === 'overview' &&
          fillVars(step.text, vars)
            .split('\n\n')
            .map((paragraph, i) => <p key={i}>{withCode(paragraph)}</p>)}
        {tab === 'failure' && step.failure && (
          <>
            <Detail term={labels.symptoms} value={withCode(step.failure.symptoms)} />
            <Detail term={labels.impact} value={withCode(step.failure.impact)} />
            <Detail term={labels.recovery} value={withCode(step.failure.recovery)} />
          </>
        )}
      </div>

      {(step.docs || step.code || showFlag) && (
        <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
          {step.docs && (
            <a className="underline" href={step.docs.href}>
              {step.docs.label}
            </a>
          )}
          {step.code && (
            <span>
              Code:{' '}
              <a
                className="underline"
                href={codeUrl(step.code, PROJECT.repos, vars)}
                target="_blank"
                rel="noreferrer"
              >
                {step.code.path}
              </a>
            </span>
          )}
          {showFlag && (
            <span>
              Flag: <code className={CODE_CLASS}>{step.flag}</code>
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/** A finality with a glossary entry links to it. */
function FinalityBadge({ finality }: { finality: string }) {
  const { label, term } = PROJECT.finality[finality]!;
  if (term === undefined) return <span className={BADGE_CLASS}>{label}</span>;
  return (
    <a className={`${BADGE_CLASS} underline`} href={`/glossary#${term}`}>
      {label}
    </a>
  );
}

// A run-in term, as the flow source writes it.
function Detail({ term, value }: { term: string; value: ReactNode }) {
  return (
    <p>
      <strong className="font-semibold">{term}.</strong> {value}
    </p>
  );
}
