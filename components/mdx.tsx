import { Accordions } from 'fumadocs-ui/components/accordion';
import { ImageZoom, type ImageZoomProps } from 'fumadocs-ui/components/image-zoom';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tabs } from 'fumadocs-ui/components/tabs';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import type { ComponentProps, ElementType, ReactNode } from 'react';

import { InLink } from '@/components/HoverPopover/in-link';
import { LinkPreview } from '@/components/LinkPreview';
import { Accordion } from '@/components/mdx/Accordion';
import { AddressExplorerLink } from '@/components/mdx/AddressExplorerLink';
import { Callout } from '@/components/mdx/Callout';
import { Tab } from '@/components/mdx/FindableTab';
import { ReferenceList } from '@/components/mdx/ReferenceList';
import { SectionCards } from '@/components/mdx/SectionCards';
import { Term } from '@/components/mdx/Term';
import { Var } from '@/components/mdx/Var';
import { EdgeChallengeFlow } from '@/components/widgets/EdgeChallengeFlow';
import { FlowDiagram } from '@/components/widgets/FlowDiagram';
import { OpenAPIPage } from '@/components/widgets/OpenAPIPage';
import {
  ChecklistItem,
  ConfigGuidance,
  TroubleshootingChecklist,
  TroubleshootingConfig,
  TroubleshootingReport,
} from '@/components/widgets/Troubleshooting';
import { VendingMachine } from '@/components/widgets/VendingMachine';
import { cn } from '@/lib/cn';
import { getPagePreviewUrl, source } from '@/lib/source';

/** `pageUrl` is the URL of the docs page being rendered, which `<SectionCards>` needs. */
export function getMDXComponents(components?: MDXComponents, pageUrl?: string) {
  const merged = {
    ...defaultMdxComponents,
    Accordion,
    Accordions,
    AEL: AddressExplorerLink,
    Callout,
    EdgeChallengeFlow,
    FlowDiagram,
    ImageZoom,
    OpenAPIPage,
    // Markdown images arrive with `src`, `width` and `height` that remark-image measured from
    // `public/`. `rounded-lg` matches the Fumadocs default `img` this mapping replaces.
    img: (props: ComponentProps<'img'>) => (
      <ImageZoom {...(props as ImageZoomProps)} className={cn('rounded-lg', props.className)} />
    ),
    ReferenceList,
    SectionCards: (props: { children?: ReactNode }) => (
      <SectionCards {...props} pageUrl={pageUrl} />
    ),
    Step,
    Steps,
    Tab,
    Tabs,
    Term,
    ChecklistItem,
    ConfigGuidance,
    TroubleshootingChecklist,
    TroubleshootingConfig,
    TroubleshootingReport,
    Var,
    VendingMachine,
    ...components,
  };
  // Whichever `a` won the merge, usually the docs page's `createRelativeLink`.
  const Link = merged.a as ElementType<ComponentProps<'a'>>;

  return {
    ...merged,
    a: ({ children, ...props }: ComponentProps<'a'>) => {
      // Plain text cannot hold a <Term>, so only element children pay for the client boundary.
      const content = typeof children === 'string' ? children : <InLink>{children}</InLink>;
      // Next's <Link> prefetches every same-origin href in the viewport, so a PDF under `public/`
      // renders as a plain anchor to keep the browser from downloading it ahead of a click.
      if (props.href?.startsWith('/') && /\.pdf$/i.test(props.href.split(/[?#]/)[0])) {
        return <a {...props}>{content}</a>;
      }
      // Hash-only and external hrefs do not start with `/`, so they never get a preview.
      const target = props.href?.startsWith('/') ? source.getPageByHref(props.href) : undefined;
      // `/` resolves to `content/docs/index.mdx`, which no route renders: the `(home)` page does.
      if (!target || target.page.slugs.length === 0) return <Link {...props}>{content}</Link>;
      return (
        <LinkPreview
          previewUrl={getPagePreviewUrl(target.page).url}
          hash={target.hash || undefined}
        >
          <Link {...props}>{content}</Link>
        </LinkPreview>
      );
    },
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
