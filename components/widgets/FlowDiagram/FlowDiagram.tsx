'use client';

import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { ComponentCard } from './ComponentCard.tsx';
import { DetailOverlay } from './DetailOverlay.tsx';
import { MapCanvas, type MapState } from './MapCanvas.tsx';
import { MapLegend } from './MapLegend.tsx';
import { PathTabs, panelId, tabId } from './PathTabs.tsx';
import { StepCaption, StepList, StepStrip } from './StepPanel.tsx';
import { CANVAS_STYLE, FLOWS, type FlowId, PROJECT, THEME } from './flows.ts';
import { stepMarks } from './marks.ts';
import { type Flow, type FlowMap, type Step, type StepDetail, flowPaths } from './model.ts';
import { type PathCount, WHOLE_FLOW } from './navigation.ts';
import {
  SITE_HEADER,
  motionDuration,
  siteHeaderPx,
  useStepNavigation,
} from './useStepNavigation.ts';

function flowView(flow: Flow, map: FlowMap) {
  const paths = flowPaths(flow);
  return {
    flow,
    map,
    paths,
    // Stable per flow: `useStepNavigation` takes it as an effect dependency.
    counts: paths.map((path) => ({ id: path.id, stepCount: path.steps.length })) as PathCount[],
    marks: paths.map((path) => stepMarks(path.steps, map)),
  };
}

// Only a flow with a map renders on a page. A scene-only detail flow opens in the dialog.
const VIEWS = Object.fromEntries(
  Object.entries(FLOWS).flatMap(([id, flow]: [string, Flow]) =>
    flow.map ? [[id, flowView(flow, flow.map)]] : [],
  ),
) as Partial<Record<FlowId, ReturnType<typeof flowView>>>;

/** What `steps` light on the map, and the edges of the current step, which move. */
function mapState(
  steps: readonly Step[],
  index: number,
  selected: string | null,
  map: FlowMap,
): MapState {
  const shown = index === WHOLE_FLOW ? steps : [steps[index]!];
  const current = index === WHOLE_FLOW ? undefined : steps[index];
  return {
    litParts: new Set(shown.flatMap((step) => step.actors)),
    litEdges: new Set(shown.flatMap((step) => step.edges)),
    currentEdges: new Set(current?.edges ?? []),
    lane:
      current && map.bands.some((band) => band.lane === current.txChain)
        ? current.txChain
        : undefined,
    selected,
    step: index,
  };
}

/**
 * A flow on one fixed map that always shows every part, with the steps of the selected path beside
 * or under it. The whole flow lights every step; a step lights only its own parts and edges.
 * Selecting a part opens its card. Server-rendered as the whole flow of the first path.
 */
/**
 * The map's one control, over its top right corner: full screen on and off. Escape also leaves
 * full screen.
 */
function FullScreenButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const label = on ? 'Exit full screen' : 'Full screen';
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      aria-keyshortcuts={on ? 'Escape' : undefined}
      title={on ? `${label} (Esc)` : label}
      onClick={onToggle}
      className="absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-md shadow-md focus-visible:outline-(--flow-focus)"
      style={
        {
          'background': THEME.chip,
          'color': THEME.ink,
          'border': `1px solid ${THEME.connector}`,
          '--flow-focus': THEME.focus,
        } as CSSProperties
      }
      data-full-screen-toggle=""
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
        <path
          d={
            on ? 'M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4' : 'M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4'
          }
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export default function FlowDiagramView({ flowId }: { flowId: FlowId }) {
  const view = VIEWS[flowId];
  if (!view) throw new Error(`Flow "${flowId}" has no map, so no page can render it`);
  const { flow, map, paths, counts, marks } = view;
  const { path, index, goTo, selectPath, showAll } = useStepNavigation(counts);
  const [selected, setSelected] = useState<string | null>(null);
  const [openDetail, setOpenDetail] = useState<StepDetail | null>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Set by the detail dialog's last Next. The button that opened the dialog is gone on the step it
  // lands on, so focus goes to Next instead, and the arrow keys keep working.
  const finishedDetail = useRef(false);
  useEffect(() => {
    if (openDetail || !finishedDetail.current) return;
    finishedDetail.current = false;
    rootRef.current?.querySelector<HTMLElement>('[data-step-next]')?.focus();
  }, [openDetail]);
  const current = paths[path]!;
  const state = useMemo(
    () => mapState(current.steps, index, selected, map),
    [current, index, selected, map],
  );
  const labels = flow.card ?? PROJECT.card;

  // Full screen fixes the widget over the page, sized to the screen (app/global.css). The page
  // behind stops scrolling, and leaving restores its position, which moved when the widget
  // left the page flow. The scrollbar gutter app/global.css keeps goes too, or it shows as a strip
  // beside the fixed widget.
  useEffect(() => {
    if (!fullScreen) return;
    const page = document.documentElement;
    const scrollY = window.scrollY;
    const { overflow, scrollbarGutter } = page.style;
    page.style.overflow = 'hidden';
    page.style.scrollbarGutter = 'auto';
    return () => {
      page.style.overflow = overflow;
      page.style.scrollbarGutter = scrollbarGutter;
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    };
  }, [fullScreen]);

  // In full screen, Escape closes an open card first, then leaves full screen, from anywhere on the
  // page. Not while the detail dialog is open: there Escape closes only the dialog.
  useEffect(() => {
    if (!fullScreen || openDetail) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (selected) setSelected(null);
      else setFullScreen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [fullScreen, openDetail, selected]);

  // After a step change, bring the step's parts into view: sideways inside the map frame when the
  // map is wider than it (a phone), and up or down into the space between the site header and the
  // sticky step strip. Full screen fits the screen, so only the map frame can scroll, sideways on a
  // phone. Nothing moves when the parts are already in view.
  useEffect(() => {
    const frame = mapRef.current;
    const root = rootRef.current;
    if (!frame || !root || index === WHOLE_FLOW) return;
    const boxes = [...frame.querySelectorAll('[data-part][data-lit]')].map((part) =>
      part.getBoundingClientRect(),
    );
    if (boxes.length === 0) return;
    const behavior = motionDuration() ? 'smooth' : 'auto';
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    const top = Math.min(...boxes.map((box) => box.top));
    const bottom = Math.max(...boxes.map((box) => box.bottom));
    const view = frame.getBoundingClientRect();
    if (frame.scrollWidth > frame.clientWidth && (left < view.left || right > view.right)) {
      frame.scrollBy({ left: (left + right) / 2 - (view.left + view.width / 2), behavior });
    }
    if (fullScreen) {
      // The step text and the step list share the panel's scroll area: a new step reads from its
      // start, even when it was picked from the list further down.
      root.querySelector('[data-step-detail]')?.scrollTo({ top: 0 });
      return;
    }
    const strip = root.querySelector<HTMLElement>('[data-step-panel]');
    const stuck = strip && getComputedStyle(strip).position === 'sticky';
    const header = siteHeaderPx(frame);
    const floor = window.innerHeight - (stuck ? strip.getBoundingClientRect().height : 0);
    if (top < header || bottom > floor) {
      const room = floor - header;
      const height = bottom - top;
      const shift = height > room ? top - header : top - header - (room - height) / 2;
      window.scrollBy({ top: shift, behavior });
    }
  }, [path, index, fullScreen]);
  const actor = selected ? flow.actors.find((each) => each.id === selected) : undefined;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // React bubbles keys from the detail dialog's portal up to here. Escape there closes the
    // dialog, and must not also return the map to the whole flow.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === 'ArrowRight') goTo(index === WHOLE_FLOW ? 0 : index + 1);
    else if (event.key === 'ArrowLeft' && index > 0) goTo(index - 1);
    // In full screen, the document listener above owns Escape.
    else if (event.key === 'Escape' && fullScreen) return;
    else if (event.key === 'Escape' && selected) setSelected(null);
    else if (event.key === 'Escape' && index !== WHOLE_FLOW) showAll();
  };

  const body = (
    // Stacked: the map with the key along its bottom, the sticky step strip, then the step list. On
    // a wide, short screen the strip sits beside the map instead. Full screen keeps all of it: the
    // map and key, and the rest in a panel beside or under them (app/global.css).
    <div className="grid gap-3 p-3" data-map-body="">
      <figure className="m-0 grid content-start gap-2">
        {fullScreen && <StepCaption path={current} index={index} />}
        {/* The map and what floats over it. The full screen button sits in the top right corner,
            which no sticky strip or short screen covers. */}
        <div className="relative" data-map-stage="">
          <div
            ref={mapRef}
            style={{ ...CANVAS_STYLE, scrollMarginTop: SITE_HEADER }}
            className="overflow-x-auto rounded-lg"
            data-map-frame=""
          >
            <MapCanvas
              flow={flow}
              map={map}
              state={state}
              marks={marks[path]!}
              onSelectPart={(id) => setSelected((was) => (was === id ? null : id))}
              onGoToStep={goTo}
            />
          </div>
          <FullScreenButton on={fullScreen} onToggle={() => setFullScreen((was) => !was)} />
          {actor && (
            // Over the map, in the top corner away from the part, so the part stays in view. On
            // the right it starts below the full screen button.
            <div
              className={[
                'absolute z-10 w-[min(340px,calc(100%-1rem))] overflow-y-auto rounded-lg shadow-lg',
                map.nodes[actor.id]!.x > map.width / 2
                  ? 'top-2 left-2 max-h-[calc(100%-1rem)]'
                  : 'top-13 right-2 max-h-[calc(100%-3.75rem)]',
              ].join(' ')}
            >
              <ComponentCard flow={flow} actor={actor} onClose={() => setSelected(null)} />
            </div>
          )}
        </div>
        <MapLegend flow={flow} />
      </figure>
      {/* On the page this wrapper is display: contents, so its children lay out in the body grid.
          In full screen it is the side panel (app/global.css). */}
      <div className="contents" data-map-side="">
        <StepStrip
          path={current}
          index={index}
          labels={labels}
          onGo={goTo}
          onShowAll={showAll}
          onOpenDetail={(step) => setOpenDetail(step.detail ?? null)}
        >
          {fullScreen && <StepList path={current} index={index} onGo={goTo} />}
        </StepStrip>
        {!fullScreen && (
          <div className="grid content-start gap-3" data-map-below="">
            <StepList path={current} index={index} onGo={goTo} />
          </div>
        )}
      </div>
    </div>
  );

  return (
    // Focusable root, so ArrowLeft and ArrowRight step only while focus is inside the widget.
    <div
      ref={rootRef}
      role="region"
      aria-label={`${flow.title} diagram`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className={[
        'not-prose @container',
        // z-[999]: above the site header, below the detail dialog at z-[1000].
        fullScreen
          ? 'fixed inset-0 z-[999] flex flex-col bg-fd-background'
          : 'my-6 rounded-lg border border-fd-border',
      ].join(' ')}
      data-flow-map={flow.id}
      data-full-screen={fullScreen ? '' : undefined}
      style={{ '--map-ratio': map.width / map.height } as CSSProperties}
    >
      <PathTabs
        flowId={flow.id}
        paths={paths}
        selected={path}
        onSelect={(next) => {
          if (next !== path) selectPath(next);
        }}
      />
      {paths.length > 1 ? (
        <div role="tabpanel" id={panelId(flow.id)} aria-labelledby={tabId(flow.id, current.id)}>
          {body}
        </div>
      ) : (
        body
      )}
      {openDetail && (
        <DetailOverlay
          flow={openDetail.flow}
          labels={labels}
          anchorRef={mapRef}
          onClose={() => setOpenDetail(null)}
          onFinish={() => {
            finishedDetail.current = true;
            const next = openDetail.next;
            goTo(next ? current.steps.findIndex((other) => other.id === next) : index + 1);
          }}
        />
      )}
    </div>
  );
}
