import type { CSSProperties } from 'react';

import { PROJECT, THEME } from './flows.ts';
import { type Flow, kindKey } from './model.ts';

const SWATCH = 'inline-block h-[1.2em] w-[1.5em] shrink-0';
// The width of the key on one line: per character of text, per entry (a 1.5em swatch, the 0.45em
// gap after it and the 0.55em gap before the next entry), and the swatch borders, which do not
// scale. Measured in Inter on a key of 141 characters and 7 entries, text runs 0.468em a character.
// The margin covers labels with wider letters.
const EM_PER_CHAR = 0.468;
const EM_PER_ENTRY = 1.5 + 0.45 + 0.55;
const PX_PER_ENTRY = 4;
const MARGIN = 1.02;
// The key sits on THEME.chip, about as dark as the band tints, so each box swatch has the 2px
// THEME.active border and the glow a lit box has on the map, and the outline swatches are as heavy.
const OUTLINE = 2;

/**
 * The key, a strip along the bottom of the map: each kind of box the flow draws, drawn like its lit
 * box, then optional parts, operator outlines and the chain bands.
 */
export function MapLegend({ flow }: { flow: Flow }) {
  const map = flow.map!;
  const kinds = Object.entries(PROJECT.kinds).filter(([id]) =>
    flow.actors.some((actor) => actor.kind === id),
  );
  const groups = [...new Set(map.groups.map((group) => group.group))];
  const optional = flow.actors.some((actor) => actor.optional);
  const texts = [
    ...kinds.map(([id, kind]) => kindKey(flow, id, kind)),
    ...(optional ? [PROJECT.map.optional] : []),
    ...groups.map((id) => PROJECT.groups[id]!.label),
    ...map.bands.map((band) => PROJECT.lanes[band.lane]!.label),
  ];
  const ems = MARGIN * (EM_PER_CHAR * texts.join('').length + EM_PER_ENTRY * texts.length - 0.55);
  const px = PX_PER_ENTRY * texts.length;
  return (
    // The wrapper is the query container, so the key sizes to the map column it sits in, whether
    // that is the whole widget or the column beside the step panel.
    <div className="@container" data-map-key="">
      <ul
        aria-label="Key"
        // As large as fits one line, from 11px to 14px: the wrapper's width less the key's 24px of
        // padding. Too narrow for 11px, it wraps.
        className="flex flex-wrap items-center gap-x-[0.55em] gap-y-[0.35em] rounded-lg px-3 py-1.5 leading-[1.4]"
        style={
          {
            background: THEME.chip,
            color: THEME.ink,
            fontFamily: THEME.font,
            fontSize: `clamp(11px, calc((100cqi - 24px - ${px}px) / ${ems.toFixed(1)}), 14px)`,
          } as CSSProperties
        }
      >
        {kinds.map(([id, kind]) => {
          const { shape, fill, sub } = kind.widget;
          return (
            <li key={id} className="flex items-center gap-[0.45em]">
              <span
                aria-hidden="true"
                className={SWATCH}
                style={{
                  background: fill,
                  border: `${OUTLINE}px solid ${THEME.active}`,
                  borderRadius: shape === 'pill' ? 999 : shape === 'double' ? 2 : 4,
                  // The glow a lit box has, which also sets box swatches apart from band swatches.
                  boxShadow: [
                    `0 0 0 2px color-mix(in srgb, ${THEME.badge} 45%, transparent)`,
                    ...(shape === 'double'
                      ? [`inset 0 0 0 2px ${fill}`, `inset 0 0 0 3px ${sub}`]
                      : []),
                  ].join(', '),
                }}
              />
              {kindKey(flow, id, kind)}
            </li>
          );
        })}
        {optional && (
          <li className="flex items-center gap-[0.45em]">
            <span
              aria-hidden="true"
              className={SWATCH}
              style={{ borderRadius: 4, border: `${OUTLINE}px dashed ${THEME.connector}` }}
            />
            {PROJECT.map.optional}
          </li>
        )}
        {groups.map((id) => (
          <li key={id} className="flex items-center gap-[0.45em]">
            <span
              aria-hidden="true"
              className={SWATCH}
              style={{ borderRadius: 4, border: `${OUTLINE}px dashed ${THEME.ink}` }}
            />
            {PROJECT.groups[id]!.label}
          </li>
        ))}
        {map.bands.map((band) => {
          const lane = PROJECT.lanes[band.lane]!;
          return (
            <li key={band.lane} className="flex items-center gap-[0.45em]">
              <span
                aria-hidden="true"
                className={SWATCH}
                style={{
                  borderRadius: 4,
                  background: lane.widget!.fill[1],
                  border: `${OUTLINE}px solid ${lane.widget!.border[1]}`,
                }}
              />
              {lane.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
