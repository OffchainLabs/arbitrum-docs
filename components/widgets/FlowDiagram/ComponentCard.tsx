import type { Ref } from 'react';

import { LinkPreview } from '@/components/LinkPreview';
import { vars } from '@/content/vars';

import { withCode } from './StepCard.tsx';
import { PROJECT } from './flows.ts';
import { type Actor, type Flow, kindKey } from './model.ts';
import { fillVars } from './text.ts';

/**
 * What a part on the map is: where it runs, who runs it, what it does, and a docs link. The widget
 * moves focus to `headingRef` when the card opens, so a screen reader reads it and Tab continues
 * inside it.
 */
export function ComponentCard({
  flow,
  actor,
  onClose,
  headingRef,
}: {
  flow: Flow;
  actor: Actor;
  onClose: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const kind = PROJECT.kinds[actor.kind]!;
  const lane = PROJECT.lanes[actor.chain]!;
  return (
    <section
      aria-label={`${actor.label}: what it does`}
      data-component-card=""
      className="grid gap-2 rounded-lg border border-fd-border bg-fd-card p-3 text-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs tracking-wide text-fd-muted-foreground uppercase">{lane.label}</p>
          <h3 ref={headingRef} tabIndex={-1} className="text-base font-semibold">
            {actor.label}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-fd-border px-2 py-0.5 text-xs"
        >
          Close
        </button>
      </div>
      <p>
        <span className="inline-block rounded-full bg-fd-primary/15 px-2 py-0.5 text-xs font-medium text-fd-primary">
          {kindKey(flow, actor.kind, kind)}
          {actor.tech && kind.widget.shape === 'double' ? ` · ${actor.tech}` : ''}
          {actor.optional ? ' · optional' : ''}
        </span>
      </p>
      {actor.runs && (
        <p>
          <span className="text-fd-muted-foreground">Runs: </span>
          {fillVars(actor.runs, vars)}
        </p>
      )}
      {actor.card ? (
        <>
          <p>{withCode(fillVars(actor.card.body, vars))}</p>
          {actor.card.facts.length > 0 && (
            <ul className="ml-4 grid list-disc gap-1">
              {actor.card.facts.map((fact) => (
                <li key={fact}>{withCode(fillVars(fact, vars))}</li>
              ))}
            </ul>
          )}
        </>
      ) : (
        actor.tech && <p>{actor.tech}</p>
      )}
      {actor.docs && (
        <p>
          <LinkPreview previewUrl={actor.docs.previewUrl}>
            <a className="font-medium text-fd-primary underline" href={actor.docs.href}>
              Read the docs page
            </a>
          </LinkPreview>
        </p>
      )}
    </section>
  );
}
