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
import { WHOLE_MAP, partsBox, stepFocus, toView, zoomView } from './zoom.ts';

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
 * A toggle in the controls column on the map's right, so it never covers the map. Drawn as a
 * 16-unit stroked icon.
 */
function MapButton({
  label,
  title = label,
  on,
  onToggle,
  icon,
  className,
  ...data
}: {
  'label': string;
  'title'?: string;
  'on': boolean;
  'onToggle': () => void;
  'icon': string;
  'className': string;
  'aria-keyshortcuts'?: string;
} & Record<`data-${string}`, string>) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      title={title}
      onClick={onToggle}
      className={`absolute right-1 grid size-9 place-items-center rounded-md shadow-md focus-visible:outline-(--flow-focus) ${className}`}
      style={
        {
          'background': THEME.chip,
          'color': THEME.ink,
          'border': `1px solid ${THEME.connector}`,
          '--flow-focus': THEME.focus,
        } as CSSProperties
      }
      {...data}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
        <path
          d={icon}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** Full screen on and off, at the top of the controls column. Escape also leaves full screen. */
function FullScreenButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const label = on ? 'Exit full screen' : 'Full screen';
  return (
    <MapButton
      label={label}
      title={on ? `${label} (Esc)` : label}
      aria-keyshortcuts={on ? 'Escape' : undefined}
      on={on}
      onToggle={onToggle}
      icon={
        on ? 'M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4' : 'M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4'
      }
      className="top-2"
      data-full-screen-toggle=""
    />
  );
}

/**
 * Zoom to each step on and off, below full screen. On, a step zooms the map to the parts, edges
 * and badge it uses; off, the map always shows every part. The whole flow shows the whole map.
 * The icon shows what a press does: a magnifier with a plus to zoom, with a minus to show it all.
 */
function ZoomButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <MapButton
      label="Zoom to each step"
      title={on ? 'Show the whole map at every step' : 'Zoom to each step'}
      on={on}
      onToggle={onToggle}
      icon={`M7 2.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M10.3 10.3L14 14M5 7h4${on ? '' : 'M7 5v4'}`}
      className="top-13"
      data-zoom-toggle=""
    />
  );
}

/**
 * On the page, Back and Next: an arrow against each side of the map, in the map's frame
 * (app/global.css). Full screen has them as buttons in its panel instead.
 */
function StepArrow({
  to,
  disabled,
  onGo,
}: {
  to: 'back' | 'next';
  disabled: boolean;
  onGo: () => void;
}) {
  const back = to === 'back';
  return (
    <button
      type="button"
      aria-label={back ? 'Back' : 'Next'}
      aria-disabled={disabled}
      aria-keyshortcuts={back ? 'ArrowLeft' : 'ArrowRight'}
      onClick={onGo}
      className={[
        'grid shrink-0 place-items-center rounded-md px-0.5 py-1 text-(--flow-arrow) hover:text-(--flow-arrow-on) focus-visible:outline-(--flow-focus) aria-disabled:opacity-30 aria-disabled:hover:text-(--flow-arrow)',
        // Back is its own column of the frame. Next sits in the controls column, against the map.
        back ? 'sticky left-0 z-[5]' : 'my-auto mr-auto',
      ].join(' ')}
      style={
        {
          '--flow-arrow': THEME.connector,
          '--flow-arrow-on': THEME.ink,
          '--flow-focus': THEME.focus,
        } as CSSProperties
      }
      {...(back ? { 'data-step-back': '' } : { 'data-step-next': '' })}
    >
      <svg
        viewBox="0 0 24 64"
        className="h-14 w-auto @min-[1160px]:h-20"
        fill="none"
        aria-hidden="true"
      >
        <path
          d={back ? 'M20 4 4 32l16 28' : 'M4 4l16 28L4 60'}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/**
 * A flow on one fixed map that always shows every part, with the steps of the selected path beside
 * or under it. The whole flow lights every step; a step lights only its own parts and edges, and
 * zooms the map to them unless the reader turns zoom off. Selecting a part opens its card.
 * Server-rendered as the whole flow of the first path.
 */
export default function FlowDiagramView({ flowId }: { flowId: FlowId }) {
  const view = VIEWS[flowId];
  if (!view) throw new Error(`Flow "${flowId}" has no map, so no page can render it`);
  const { flow, map, paths, counts, marks } = view;
  const nav = useStepNavigation(counts);
  const { path, index, goTo, selectPath, showAll } = nav;
  const [selected, setSelected] = useState<string | null>(null);
  const [openDetail, setOpenDetail] = useState<StepDetail | null>(null);
  // The map's detail trigger blinks until the reader has opened a detail once.
  const [seenDetail, setSeenDetail] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [zoom, setZoom] = useState(true);
  // The share of the map's width its frame shows: under 1 when the frame scrolls sideways.
  const [visible, setVisible] = useState(1);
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
  const stepDetail = index === WHOLE_FLOW ? undefined : current.steps[index]!.detail;
  // The dialog opens from the position, so a `-detail` hash opens it too. It outlives the position:
  // its last Next moves to another step, which clears `nav.detail`, while the dialog fades out.
  useEffect(() => {
    if (nav.detail && stepDetail) {
      setOpenDetail(stepDetail);
      setSeenDetail(true);
    } else if (!finishedDetail.current) setOpenDetail(null);
  }, [nav.detail, stepDetail]);
  const state = useMemo(
    () => mapState(current.steps, index, selected, map),
    [current, index, selected, map],
  );
  const mapView = useMemo(
    () =>
      zoom && index !== WHOLE_FLOW
        ? zoomView(map, stepFocus(current.steps[index]!, index, map, marks[path]!), visible)
        : WHOLE_MAP,
    [zoom, index, current, map, marks, path, visible],
  );

  // A transform does not change layout, so the zoom never feeds back into this measure.
  useEffect(() => {
    const frame = mapRef.current;
    const svg = frame?.querySelector('[data-map-svg]');
    if (!frame || !svg) return;
    const measure = () => {
      const drawn = svg.getBoundingClientRect().width;
      // A frame that scrolls has no free space, so what it holds beside the map (Back and the
      // controls column, which stick to its edges) is its scroll width less the map.
      const beside = frame.scrollWidth - drawn;
      setVisible(drawn > 0 ? Math.min(1, (frame.clientWidth - beside) / drawn) : 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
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
  // map is wider than it (a phone), and up or down into the space under the site header. Full
  // screen fits the screen, so only the map frame can scroll, sideways on a
  // phone. Nothing moves when the parts are already in view.
  // The parts' screen boxes come from the map and the zoom, not from the drawn parts, which are
  // still mid zoom when this runs.
  useEffect(() => {
    const frame = mapRef.current;
    const root = rootRef.current;
    const svg = frame?.querySelector('[data-map-svg]');
    if (!frame || !root || !svg || index === WHOLE_FLOW) return;
    const parts = partsBox(current.steps[index]!.actors, map);
    if (!parts) return;
    const behavior = motionDuration() ? 'smooth' : 'auto';
    const drawn = svg.getBoundingClientRect();
    const px = drawn.width / map.width;
    const topLeft = toView(mapView, parts);
    const bottomRight = toView(mapView, { x: parts.x + parts.width, y: parts.y + parts.height });
    const left = drawn.left + topLeft.x * px;
    const right = drawn.left + bottomRight.x * px;
    const top = drawn.top + topLeft.y * px;
    const bottom = drawn.top + bottomRight.y * px;
    const seen = frame.getBoundingClientRect();
    if (frame.scrollWidth > frame.clientWidth && (left < seen.left || right > seen.right)) {
      frame.scrollBy({ left: (left + right) / 2 - (seen.left + seen.width / 2), behavior });
    }
    if (fullScreen) {
      // The step text and the step list share the panel's scroll area: a new step reads from its
      // start, even when it was picked from the list further down.
      root.querySelector('[data-step-detail]')?.scrollTo({ top: 0 });
      return;
    }
    const header = siteHeaderPx(frame);
    const floor = window.innerHeight;
    if (top < header || bottom > floor) {
      const room = floor - header;
      const height = bottom - top;
      const shift = height > room ? top - header : top - header - (room - height) / 2;
      window.scrollBy({ top: shift, behavior });
    }
  }, [current, index, fullScreen, map, mapView]);
  const actor = selected ? flow.actors.find((each) => each.id === selected) : undefined;

  // A part's card takes focus when it opens, so a screen reader reads it and Tab reaches its link
  // and Close next, not every other part first. When it closes, focus goes back to its part, unless
  // the reader already moved focus somewhere else (focus on the body means it was in the card).
  const cardHeadingRef = useRef<HTMLHeadingElement>(null);
  const cardOpener = useRef<string | null>(null);
  useEffect(() => {
    if (selected) {
      cardOpener.current = selected;
      cardHeadingRef.current?.focus({ preventScroll: true });
      return;
    }
    const opener = cardOpener.current;
    cardOpener.current = null;
    if (opener === null) return;
    const active = document.activeElement;
    if (active !== null && active !== document.body) return;
    rootRef.current
      ?.querySelector<SVGGElement>(`[data-part="${opener}"]`)
      ?.focus({ preventScroll: true });
  }, [selected]);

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
    // Stacked: the map with the key along its bottom, the step strip, then the step list. On
    // a wide, short screen the strip sits beside the map instead. Full screen keeps all of it: the
    // map and key, and the rest in a panel beside or under them (app/global.css).
    <div className="grid gap-3 p-3" data-map-body="">
      <figure className="m-0 grid content-start gap-2">
        {fullScreen && <StepCaption path={current} index={index} />}
        {/* The frame is a row: Back, the map, and a controls column with the full screen button
            at its top, which a short screen does not cut off. A part card floats over the map. */}
        <div className="relative min-w-0" data-map-stage="">
          <div
            ref={mapRef}
            style={{ ...CANVAS_STYLE, scrollMarginTop: SITE_HEADER }}
            className="overflow-x-auto rounded-lg"
            data-map-frame=""
          >
            {!fullScreen && (
              <StepArrow
                to="back"
                disabled={index === WHOLE_FLOW || index === 0}
                onGo={() => index > 0 && goTo(index - 1)}
              />
            )}
            <MapCanvas
              flow={flow}
              map={map}
              state={state}
              marks={marks[path]!}
              onSelectPart={(id) => setSelected((was) => (was === id ? null : id))}
              onGoToStep={goTo}
              view={mapView}
              detail={
                stepDetail && {
                  actor: stepDetail.actor,
                  blink: !seenDetail,
                  onOpen: nav.openDetail,
                }
              }
            />
            {/* The controls column on the map's right: full screen and zoom at its top, Next
                halfway up. */}
            <div
              className="sticky right-0 z-[5] flex w-11 shrink-0 flex-col self-stretch"
              data-map-controls=""
            >
              <FullScreenButton on={fullScreen} onToggle={() => setFullScreen((was) => !was)} />
              <ZoomButton on={zoom} onToggle={() => setZoom((was) => !was)} />
              {!fullScreen && (
                <StepArrow
                  to="next"
                  disabled={index === current.steps.length - 1}
                  onGo={() => goTo(index === WHOLE_FLOW ? 0 : index + 1)}
                />
              )}
            </div>
          </div>
          {actor && (
            // Over the map, in the top corner away from the part as drawn, so the part stays in
            // view. On the right it starts below the map's buttons.
            <div
              className={[
                'absolute z-10 w-[min(340px,calc(100%-1rem))] overflow-y-auto rounded-lg shadow-lg',
                toView(mapView, map.nodes[actor.id]!).x > map.width / 2
                  ? 'top-2 left-2 max-h-[calc(100%-1rem)]'
                  : 'top-24 right-2 max-h-[calc(100%-6.5rem)]',
              ].join(' ')}
            >
              <ComponentCard
                flow={flow}
                actor={actor}
                onClose={() => setSelected(null)}
                headingRef={cardHeadingRef}
              />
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
          onOpenDetail={nav.openDetail}
          finality={!fullScreen}
          stepButtons={fullScreen}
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
          onClose={() => {
            setOpenDetail(null);
            nav.closeDetail();
          }}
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
