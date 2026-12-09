/**
 * inline-code: the backtick spans a frontmatter `description` may hold, such as
 * `` Estimate gas with `eth_estimateGas` ``. A description is a plain string, not MDX, so its
 * consumers either split it into text and code segments (`components/InlineCodeText.tsx`, for the
 * page header and the link preview card) or drop the backticks (`stripInlineCode`, for the
 * metadata and the social card). An unpaired backtick stays as typed.
 * Covered by `scripts/lib/inline-code.test.ts`.
 */

export interface InlineCodeSegment {
  code: boolean;
  text: string;
}

const CODE_SPAN = /`([^`]+)`/g;

/** Text and code segments in source order; empty text segments are left out. */
export function splitInlineCode(text: string): InlineCodeSegment[] {
  const segments: InlineCodeSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(CODE_SPAN)) {
    if (match.index > last) segments.push({ code: false, text: text.slice(last, match.index) });
    segments.push({ code: true, text: match[1] });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ code: false, text: text.slice(last) });
  return segments;
}

/** The text with each paired backtick removed, for surfaces that cannot style code. */
export function stripInlineCode(text: string): string {
  return text.replace(CODE_SPAN, '$1');
}
