'use client';

import dynamic from 'next/dynamic';

import type { FlowId } from './flows.ts';

/**
 * Lazy boundary for the flow diagrams.
 *
 * `components/mdx.tsx` reaches every docs page, and the generated flows are large, while only a
 * few pages render one. `next/dynamic` keeps them in their own chunk. The map is plain SVG at
 * fixed coordinates, so it renders on the server: a reader without JavaScript sees the whole flow
 * and its step list.
 */
const LazyFlowDiagram = dynamic<{ flowId: FlowId }>(() => import('./FlowDiagram.tsx'));

export function FlowDiagram({ flow }: { flow: FlowId }) {
  // Server-rendered, so app/global.css gives the page's table of contents column to the diagram
  // from the first paint.
  return (
    <div data-flow-diagram="">
      <LazyFlowDiagram flowId={flow} />
    </div>
  );
}
