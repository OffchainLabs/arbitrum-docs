import { type CSSProperties, type KeyboardEvent, useId } from 'react';

import { PROJECT, THEME } from './flows.ts';
import {
  BAND_LABEL,
  LOGO_GAP,
  MAP_TEXT,
  badgeBox,
  chipBox,
  chipLabel,
  edgePath,
  textWidth,
} from './mapMetrics.ts';
import type { StepMark } from './marks.ts';
import type { Actor, Flow, FlowEdge, FlowMap, MapBox, MapLabel, Point } from './model.ts';
import { type MapView, WHOLE_MAP, viewTransform } from './zoom.ts';

/** What the map lights: the parts and edges in use, and the edges of the current step. */
export interface MapState {
  litParts: ReadonlySet<string>;
  litEdges: ReadonlySet<string>;
  currentEdges: ReadonlySet<string>;
  // The lane whose band is highlighted: where the transaction is during the current step.
  lane: string | undefined;
  selected: string | null;
  // The step index each badge marks as current, or -1 for the whole flow.
  step: number;
}

interface MapCanvasProps {
  flow: Flow;
  map: FlowMap;
  state: MapState;
  marks: StepMark[];
  // Without it the parts are not buttons, as in the detail dialog, where a part has no card.
  onSelectPart?: (id: string) => void;
  onGoToStep: (index: number) => void;
  // The current step's detail flow: the part it looks inside gets a trigger that opens it.
  detail?: { actor: string; blink: boolean; onOpen: () => void };
  // On a page, app/global.css sizes the map to the viewport (`data-map-svg`); in the dialog it
  // takes the dialog's width.
  fit?: 'page' | 'width';
  // The part of the map in view. The server and the whole flow show the whole map.
  view?: MapView;
}

const SVG_FONT = { fontFamily: THEME.font };

function Chip({
  label,
  text,
  size = MAP_TEXT.label,
}: {
  label: MapLabel;
  text: string;
  size?: number;
}) {
  const box = chipBox(label);
  return (
    <>
      <rect x={box.x} y={box.y} width={box.width} height={box.height} rx={4} fill={THEME.chip} />
      <text x={label.x} y={label.y} textAnchor={label.anchor} fontSize={size} fill={THEME.ink}>
        {label.arrow && <tspan aria-hidden="true">{`${label.arrow} `}</tspan>}
        {text}
      </text>
    </>
  );
}

/** A group chip with the operator's logo, after the flow's prefix text when it has one. */
function GroupLogo({ group, logo }: { group: FlowMap['groups'][number]; logo: MapBox }) {
  const drawing = PROJECT.groups[group.group]?.logo;
  const box = chipBox(group.label);
  return (
    <>
      <rect x={box.x} y={box.y} width={box.width} height={box.height} rx={4} fill={THEME.chip} />
      {group.text && (
        <text
          x={logo.x - LOGO_GAP + 1}
          y={group.label.y}
          textAnchor="end"
          fontSize={MAP_TEXT.label}
          fill={THEME.ink}
        >
          {group.text}
        </text>
      )}
      {drawing && (
        <svg
          x={logo.x}
          y={logo.y}
          width={logo.width}
          height={logo.height}
          viewBox={`0 0 ${drawing.width} ${drawing.height}`}
        >
          {drawing.paths.map((d, i) => (
            <path key={i} d={d} fill={THEME.ink} />
          ))}
        </svg>
      )}
    </>
  );
}

function Edge({
  edge,
  map,
  lit,
  current,
  markers,
}: {
  edge: FlowEdge;
  map: FlowMap;
  lit: boolean;
  current: boolean;
  markers: { idle: string; lit: string };
}) {
  const resolved = map.edges[edge.id]!;
  const marker = `url(#${lit ? markers.lit : markers.idle})`;
  return (
    <g
      data-edge={edge.id}
      data-lit={lit ? '' : undefined}
      data-current={current ? '' : undefined}
      opacity={lit ? 1 : THEME.dimmed}
      className="motion-safe:transition-opacity motion-safe:duration-200"
    >
      <path
        d={edgePath(resolved.points)}
        fill="none"
        stroke={lit ? THEME.active : THEME.connector}
        strokeWidth={current ? 3 : lit ? 2 : 1.5}
        strokeDasharray={edge.dashed ? '5 4' : undefined}
        markerEnd={marker}
        markerStart={edge.both ? marker : undefined}
        className={current && !edge.dashed ? 'motion-safe:animate-flow-dash' : undefined}
        style={current && !edge.dashed ? { strokeDasharray: 'var(--flow-dash)' } : undefined}
      />
      {resolved.label && <Chip label={resolved.label} text={edge.label} />}
      {resolved.backLabel && edge.backLabel && (
        <Chip label={resolved.backLabel} text={edge.backLabel} />
      )}
    </g>
  );
}

interface NodeProps {
  actor: Actor;
  center: Point;
  size: { width: number; height: number };
  lit: boolean;
  selected: boolean;
  onSelect: (() => void) | undefined;
}

function Node({ actor, center, size, lit, selected, onSelect }: NodeProps) {
  const kind = PROJECT.kinds[actor.kind]!;
  const style = kind.widget;
  const x = center.x - size.width / 2;
  const y = center.y - size.height / 2;
  const radius = style.shape === 'pill' ? size.height / 2 : style.shape === 'double' ? 3 : 8;
  const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect?.();
  };
  const ring = (inset: number, props: Record<string, string | number>) => (
    <rect
      x={x - inset}
      y={y - inset}
      width={size.width + 2 * inset}
      height={size.height + 2 * inset}
      rx={radius + inset}
      fill="none"
      {...props}
    />
  );
  return (
    <g
      data-part={actor.id}
      data-lit={lit ? '' : undefined}
      {...(onSelect && {
        'role': 'button',
        'tabIndex': 0,
        'aria-pressed': selected,
        'aria-label': `${actor.label}${actor.tech ? `, ${actor.tech}` : ''}. Show what it does`,
        'onClick': onSelect,
        onKeyDown,
      })}
      opacity={lit ? 1 : THEME.dimmed}
      className={[
        onSelect ? 'cursor-pointer' : '',
        'outline-none motion-safe:transition-opacity motion-safe:duration-200',
        // The focus ring: the selected ring drawn by the browser's own focus style is unreliable on
        // SVG, so the ring below shows on :focus-visible.
        'group/node',
      ].join(' ')}
    >
      {lit && ring(4, { stroke: THEME.badge, strokeWidth: 4, strokeOpacity: 0.45 })}
      <rect
        x={x}
        y={y}
        width={size.width}
        height={size.height}
        rx={radius}
        fill={style.fill}
        stroke={lit ? THEME.active : actor.optional ? THEME.connector : 'none'}
        strokeWidth={lit ? 2.5 : 1.5}
        strokeDasharray={actor.optional ? '6 4' : undefined}
      />
      {style.shape === 'double' &&
        ring(-4, { stroke: style.sub, strokeOpacity: 0.6, strokeWidth: 1, rx: 2 })}
      {/* Solid, so a selected part never reads like the dashed border of an optional one. */}
      {selected && ring(9, { stroke: THEME.focus, strokeWidth: 3 })}
      <rect
        x={x - 6}
        y={y - 6}
        width={size.width + 12}
        height={size.height + 12}
        rx={radius + 6}
        fill="none"
        stroke={THEME.focus}
        strokeWidth={2}
        className="opacity-0 group-focus-visible/node:opacity-100"
      />
      <text
        x={center.x}
        y={center.y - 3}
        textAnchor="middle"
        fontSize={MAP_TEXT.title}
        fontWeight={600}
        fill={style.title}
      >
        {actor.label}
      </text>
      {actor.tech && (
        <text
          x={center.x}
          y={center.y + 14}
          textAnchor="middle"
          fontSize={MAP_TEXT.sub}
          fill={style.sub}
        >
          {actor.tech}
        </text>
      )}
    </g>
  );
}

function Badge({ mark, step, onGo }: { mark: StepMark; step: number; onGo: () => void }) {
  const box = badgeBox(mark.text, mark.point);
  const current = mark.steps.includes(step);
  const faded = step !== -1 && !current;
  return (
    // Mouse only: the step list is the keyboard path to the same steps.
    <g
      data-badge={mark.key}
      data-current={current ? '' : undefined}
      aria-hidden="true"
      onClick={onGo}
      opacity={faded ? 0.55 : 1}
      className="cursor-pointer"
    >
      <rect
        x={box.x}
        y={box.y}
        width={box.width}
        height={box.height}
        rx={box.height / 2}
        fill={current ? THEME.active : THEME.badge}
        stroke={current ? THEME.badge : 'none'}
        strokeWidth={2}
      />
      <text
        x={mark.point.x}
        y={mark.point.y + 4}
        textAnchor="middle"
        fontSize={MAP_TEXT.badge}
        fontWeight={700}
        fill={THEME.badgeText}
      >
        {mark.text}
      </text>
    </g>
  );
}

const DETAIL_LABEL = 'Look inside ›';
const DETAIL_HEIGHT = 18;

/** A pill on the bottom edge of a part, clear of the step badge on its top right corner. */
function DetailTrigger({
  actor,
  center,
  size,
  blink,
  onOpen,
}: {
  actor: string;
  center: Point;
  size: { height: number };
  blink: boolean;
  onOpen: () => void;
}) {
  const width = textWidth(DETAIL_LABEL, MAP_TEXT.label) + DETAIL_HEIGHT;
  const y = center.y + size.height / 2;
  return (
    // Mouse only: the "Look inside" button in the step panel is the keyboard path.
    <g
      data-detail-trigger={actor}
      data-blink={blink ? '' : undefined}
      aria-hidden="true"
      onClick={onOpen}
      className={`cursor-pointer${blink ? ' motion-safe:animate-flow-blink' : ''}`}
    >
      <rect
        x={center.x - width / 2}
        y={y - DETAIL_HEIGHT / 2}
        width={width}
        height={DETAIL_HEIGHT}
        rx={DETAIL_HEIGHT / 2}
        fill={THEME.badge}
        stroke={THEME.active}
        strokeWidth={2}
      />
      <text
        x={center.x}
        y={y + 4}
        textAnchor="middle"
        fontSize={MAP_TEXT.label}
        fontWeight={700}
        fill={THEME.badgeText}
      >
        {DETAIL_LABEL}
      </text>
    </g>
  );
}

/**
 * The whole flow on one fixed map: bands, the line between them, operator outlines, every edge
 * and part, and the step badges of the selected path. Nothing moves on the map; the state lights parts, and `view` zooms the whole drawing.
 */
export function MapCanvas({
  flow,
  map,
  state,
  marks,
  onSelectPart,
  onGoToStep,
  detail,
  fit = 'page',
  view = WHOLE_MAP,
}: MapCanvasProps) {
  const describedParts = flow.actors.map((actor) => actor.label).join(', ');
  // Per map, so a page that also has the detail dialog's map open never repeats an id.
  const arrows = `flow-arrow-${useId().replace(/[^\w-]/g, '')}`;
  const markers = { idle: `${arrows}-idle`, lit: `${arrows}-lit` };
  return (
    <svg
      viewBox={`0 0 ${map.width} ${map.height}`}
      role="group"
      aria-label={`${flow.title} map: ${describedParts}`}
      className={fit === 'page' ? 'mx-auto block h-auto' : 'block h-auto w-full'}
      data-map-svg={fit === 'page' ? '' : undefined}
      style={{ ...SVG_FONT, '--flow-dash': '7 5' } as CSSProperties}
    >
      <defs>
        {[
          [markers.idle, THEME.connector],
          [markers.lit, THEME.active],
        ].map(([id, color]) => (
          <marker
            key={id}
            id={id}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill={color} />
          </marker>
        ))}
      </defs>
      {/* The zoom: a CSS transform on everything drawn, so the SVG keeps its size and viewBox
          (app/global.css sizes it from --map-ratio). Origin 0 0, the map's top left. */}
      <g
        data-map-zoom=""
        style={{ transform: viewTransform(view), transformOrigin: '0 0' }}
        className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-in-out"
      >
        {map.bands.map((band) => {
          const lane = PROJECT.lanes[band.lane]!;
          const on = state.lane === band.lane;
          return (
            <g key={band.lane} data-band={band.lane} data-lit={on ? '' : undefined}>
              <rect
                x={band.x}
                y={band.y}
                width={band.width}
                height={band.height}
                rx={12}
                fill={lane.widget!.fill[on ? 1 : 0]}
                stroke={lane.widget!.border[on ? 1 : 0]}
                strokeWidth={on ? 2 : 1}
              />
              <Chip
                label={chipLabel(
                  lane.label.toUpperCase(),
                  { x: band.x + BAND_LABEL.x, y: band.y + BAND_LABEL.y },
                  'start',
                  MAP_TEXT.band,
                )}
                text={lane.label.toUpperCase()}
                size={MAP_TEXT.band}
              />
            </g>
          );
        })}
        {map.boundary && (
          <g aria-hidden="true">
            <line
              x1={map.boundary.x1}
              x2={map.boundary.x2}
              y1={map.boundary.y}
              y2={map.boundary.y}
              stroke={THEME.ink}
              strokeOpacity={0.6}
              strokeDasharray="2 5"
            />
            <Chip label={map.boundary.label} text={PROJECT.map.boundary} />
          </g>
        )}
        {map.groups.map((group, i) => (
          <g key={i} aria-hidden="true">
            <rect
              x={group.x}
              y={group.y}
              width={group.width}
              height={group.height}
              rx={10}
              fill="none"
              stroke={THEME.ink}
              strokeOpacity={0.8}
              strokeWidth={1.5}
              strokeDasharray="10 5"
            />
            {group.logo ? (
              <GroupLogo group={group} logo={group.logo} />
            ) : (
              <Chip label={group.label} text={group.text} />
            )}
          </g>
        ))}
        <g aria-hidden="true">
          {flow.edges.map((edge) => (
            <Edge
              key={edge.id}
              edge={edge}
              map={map}
              lit={state.litEdges.has(edge.id)}
              current={state.currentEdges.has(edge.id)}
              markers={markers}
            />
          ))}
        </g>
        {flow.actors.map((actor) => (
          <Node
            key={actor.id}
            actor={actor}
            center={map.nodes[actor.id]!}
            size={map.box}
            lit={state.litParts.has(actor.id)}
            selected={state.selected === actor.id}
            onSelect={onSelectPart && (() => onSelectPart(actor.id))}
          />
        ))}
        {marks.map((mark) => (
          <Badge
            key={mark.key}
            mark={mark}
            step={state.step}
            onGo={() => onGoToStep(mark.steps[0]!)}
          />
        ))}
        {detail && map.nodes[detail.actor] && (
          <DetailTrigger
            actor={detail.actor}
            center={map.nodes[detail.actor]!}
            size={map.box}
            blink={detail.blink}
            onOpen={detail.onOpen}
          />
        )}
      </g>
    </svg>
  );
}
