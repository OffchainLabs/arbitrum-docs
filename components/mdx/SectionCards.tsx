import { Card, Cards } from 'fumadocs-ui/components/card';
import { Children, type ReactNode, isValidElement } from 'react';

import { InlineCodeText } from '@/components/InlineCodeText';
import { getSectionCards } from '@/lib/source';

/**
 * The card grid of a section landing page: one card for each sidebar child of the section, then
 * the hand-written `<Card>` children. A hand-written card replaces the generated card with the
 * same `href`.
 */
export function SectionCards({ pageUrl, children }: { pageUrl?: string; children?: ReactNode }) {
  if (pageUrl === undefined) {
    throw new Error('<SectionCards> works only in a page under content/docs, not in a partial.');
  }
  const authoredHrefs = Children.toArray(children).flatMap((child) =>
    isValidElement<{ href?: string }>(child) && child.props.href ? [child.props.href] : [],
  );
  return (
    <Cards>
      {getSectionCards(pageUrl, authoredHrefs).map((card) => (
        <Card
          key={card.href}
          title={card.title}
          description={card.description && <InlineCodeText text={card.description} />}
          href={card.href}
        />
      ))}
      {children}
    </Cards>
  );
}
