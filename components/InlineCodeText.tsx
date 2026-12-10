import { splitInlineCode } from '@/lib/inline-code';

/**
 * A plain string with its backtick spans rendered as code, styled like the inline code pill that
 * `.prose` gives the page body, since a description sits outside `.prose`.
 */
export function InlineCodeText({ text }: { text: string }) {
  return splitInlineCode(text).map((segment, index) =>
    segment.code ? (
      <code
        key={index}
        className="rounded-[5px] border border-fd-border bg-fd-muted px-[0.375em] py-[0.125em] text-[0.875em] text-fd-foreground"
      >
        {segment.text}
      </code>
    ) : (
      segment.text
    ),
  );
}
