import { PROJECT, THEME } from './flows.ts';
import type { Flow, Scene, SceneStage, Step } from './model.ts';

// The widest the picture draws, in px, and the dialog panel width that holds it.
export const SCENE_MAX_WIDTH = 560;

// viewBox units. On a 390px phone the picture is 366px wide, so the 12-unit text renders above
// 11px.
const WIDTH = 380;
const MARGIN = 10;
const ROW_WIDTH = WIDTH - 2 * MARGIN;
const ROW_PAD = 12;
const ROW_HEAD = 36;
const ROW_GAP = 10;
const CHIP_HEIGHT = 28;
const CHIP_GAP = 8;
const CHIP_MAX_WIDTH = 72;
const BADGE_GAP = 2;
const BADGE_HEIGHT = 16;
const ROW_HEIGHT = ROW_HEAD + CHIP_HEIGHT + BADGE_GAP + BADGE_HEIGHT + 8;
const MOVE = 'motion-safe:transition-transform motion-safe:duration-600 motion-safe:ease-in-out';
const FADE = 'motion-safe:transition-opacity motion-safe:duration-200';

const rowY = (row: number) => MARGIN + row * (ROW_HEIGHT + ROW_GAP);

/** Where each chip of `stage` sits: one row per actor, in actor order, one slot per chip. */
function chipSlots(flow: Flow, stage: SceneStage, chipWidth: number) {
  const slots = new Map<string, { x: number; y: number }>();
  flow.actors.forEach((actor, row) => {
    (stage.places[actor.id] ?? []).forEach((id, slot) => {
      slots.set(id, {
        x: MARGIN + ROW_PAD + slot * (chipWidth + CHIP_GAP),
        y: rowY(row) + ROW_HEAD,
      });
    });
  });
  return slots;
}

interface SceneCanvasProps {
  flow: Flow;
  scene: Scene;
  step: Step;
}

/**
 * The scene of a detail flow: one container per actor, stacked, and the chips in the places of
 * the step's stage. A chip keeps its element across stages, so a stage change moves it.
 */
export function SceneCanvas({ flow, scene, step }: SceneCanvasProps) {
  const stage = scene.stages[step.id]!;
  const ids = Object.keys(scene.chips);
  const room = ROW_WIDTH - 2 * ROW_PAD - CHIP_GAP * (ids.length - 1);
  const chipWidth = Math.min(CHIP_MAX_WIDTH, Math.floor(room / ids.length));
  const slots = chipSlots(flow, stage, chipWidth);
  const height = rowY(flow.actors.length) - ROW_GAP + MARGIN;
  return (
    <div className="p-3" style={{ fontFamily: THEME.font }}>
      <p
        className="mx-auto mb-2 w-fit rounded-md px-3 py-1 text-center text-xs"
        style={{ background: THEME.chip, color: THEME.ink }}
      >
        {scene.legend}
      </p>
      <svg
        role="img"
        aria-label={stage.alt}
        viewBox={`0 0 ${WIDTH} ${height}`}
        // The cap leaves room for the title row, the legend and the sticky step bar, so the bar
        // never covers the picture on a short screen.
        className={[
          'mx-auto block h-auto w-full',
          'max-h-[calc(100vh_-_var(--head-h,3rem)_-_8rem)]',
          'md:max-h-[calc(92vh_-_var(--head-h,3rem)_-_8rem)]',
        ].join(' ')}
        style={{ maxWidth: SCENE_MAX_WIDTH }}
      >
        <g aria-hidden="true">
          {flow.actors.map((actor, row) => {
            const colors = PROJECT.kinds[actor.kind]!.widget;
            const active = step.actors.includes(actor.id);
            const y = rowY(row);
            return (
              <g key={actor.id} className={FADE} style={{ opacity: active ? 1 : THEME.dimmed }}>
                <rect
                  x={MARGIN}
                  y={y}
                  width={ROW_WIDTH}
                  height={ROW_HEIGHT}
                  rx={10}
                  fill={colors.fill}
                  stroke={active ? THEME.active : 'none'}
                  strokeWidth={3}
                />
                <text
                  x={MARGIN + ROW_PAD}
                  y={y + 23}
                  fill={colors.title}
                  fontSize={15}
                  fontWeight={600}
                >
                  {actor.label}
                </text>
                <text
                  x={MARGIN + ROW_WIDTH - ROW_PAD}
                  y={y + 23}
                  textAnchor="end"
                  fill={colors.sub}
                  fontSize={12}
                >
                  {actor.tech}
                </text>
              </g>
            );
          })}
          {ids.map((id) => {
            const { x, y } = slots.get(id)!;
            const boosted = stage.boosted?.includes(id) ?? false;
            return (
              <g key={id} className={MOVE} style={{ transform: `translate(${x}px, ${y}px)` }}>
                <rect width={chipWidth} height={CHIP_HEIGHT} rx={6} fill={THEME.badge} />
                <text
                  x={chipWidth / 2}
                  y={CHIP_HEIGHT / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={THEME.badgeText}
                  fontSize={14}
                  fontWeight={700}
                >
                  {scene.chips[id]}
                </text>
                <g className={FADE} style={{ opacity: boosted ? 1 : 0 }}>
                  <rect
                    y={CHIP_HEIGHT + BADGE_GAP}
                    width={chipWidth}
                    height={BADGE_HEIGHT}
                    rx={4}
                    fill={THEME.chip}
                    stroke={THEME.connector}
                  />
                  <text
                    x={chipWidth / 2}
                    y={CHIP_HEIGHT + BADGE_GAP + BADGE_HEIGHT / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={THEME.ink}
                    fontSize={12}
                  >
                    {scene.boost}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
