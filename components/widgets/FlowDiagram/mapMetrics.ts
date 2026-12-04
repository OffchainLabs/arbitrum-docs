import type { Anchor, MapBox, MapLabel, MapLogo, Point } from './model.ts';

/**
 * The sizes the map draws at, in map units, and the boxes they take. The widget draws with them,
 * and `pnpm diagrams:generate` checks the same boxes for overlaps, so the two never disagree.
 */
export const MAP_TEXT = {
  title: 14,
  sub: 11,
  label: 11,
  badge: 11,
  band: 11,
} as const;

// Average glyph width per em of the theme font, rounded up so a chip is never narrower than its
// text. Inter measures about 0.55 for mixed text.
const EM = 0.6;
const CHIP_PAD_X = 5;
const CHIP_ABOVE = 12;
const CHIP_BELOW = 5;
const BADGE_HEIGHT = 18;
// The padding inside a box, on each side of its title and sub-line.
export const BOX_PAD = 8;
// Where a band's name sits, from the band's top left corner.
export const BAND_LABEL = { x: 12, y: 20 };

export function textWidth(text: string, size: number): number {
  return Math.ceil(text.length * size * EM);
}

/**
 * A label chip for `text` with its anchor and baseline at `point`. With `arrow`, the chip also
 * holds that glyph and a space before the text.
 */
export function chipLabel(
  text: string,
  point: Point,
  anchor: Anchor,
  size: number = MAP_TEXT.label,
  arrow?: string,
) {
  const shown = arrow ? `${arrow} ${text}` : text;
  const label: MapLabel = {
    x: point.x,
    y: point.y,
    anchor,
    width: textWidth(shown, size) + 2 * CHIP_PAD_X,
  };
  if (arrow) label.arrow = arrow;
  return label;
}

// A logo in a group chip nearly fills the chip, so its wordmark reads as large as label text. It
// sits this far right of the chip's text.
const LOGO_HEIGHT = 14;
export const LOGO_GAP = 4;

/**
 * A group chip that reads `prefix` (or nothing) and then `logo`, starting at `point`. The prefix
 * ends at the logo, so any slack in its estimated width falls in the chip's left padding.
 */
export function logoChip(prefix: string, logo: MapLogo, point: Point) {
  const logoWidth = Math.ceil((LOGO_HEIGHT * logo.width) / logo.height);
  const lead = prefix ? textWidth(prefix, MAP_TEXT.label) + LOGO_GAP : 0;
  const label: MapLabel = {
    x: point.x,
    y: point.y,
    anchor: 'start',
    width: lead + logoWidth + 2 * CHIP_PAD_X,
  };
  // Centered on the chip, which runs from CHIP_ABOVE over the baseline to CHIP_BELOW under it.
  const middle = point.y - (CHIP_ABOVE - CHIP_BELOW) / 2;
  const box: MapBox = {
    x: point.x + lead,
    y: middle - LOGO_HEIGHT / 2,
    width: logoWidth,
    height: LOGO_HEIGHT,
  };
  return { label, logo: box };
}

/** The box a label chip covers. */
export function chipBox(label: MapLabel): MapBox {
  const left =
    label.anchor === 'start'
      ? label.x - CHIP_PAD_X
      : label.anchor === 'end'
        ? label.x + CHIP_PAD_X - label.width
        : label.x - label.width / 2;
  return {
    x: left,
    y: label.y - CHIP_ABOVE,
    width: label.width,
    height: CHIP_ABOVE + CHIP_BELOW,
  };
}

/** The pill a step badge covers, centered on `point`, for its text ("4" or "4, 5"). */
export function badgeBox(text: string, point: Point): MapBox {
  const width = Math.max(BADGE_HEIGHT, textWidth(text, MAP_TEXT.badge) + 10);
  return {
    x: point.x - width / 2,
    y: point.y - BADGE_HEIGHT / 2,
    width,
    height: BADGE_HEIGHT,
  };
}

/** Where a step badge sits on a part when its step lights no edge: the box's top right corner. */
export function nodeMark(center: Point, box: { width: number; height: number }): Point {
  return { x: center.x + box.width / 2 - 4, y: center.y - box.height / 2 };
}

/** The badge text: the step numbers, joined. */
export function badgeText(numbers: readonly number[]): string {
  return numbers.join(', ');
}
