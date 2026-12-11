/**
 * section-cards: the cards `<SectionCards>` generates on a section landing page, one for each
 * direct child of that section in the sidebar. `components/mdx/SectionCards.tsx` renders them and
 * `getLLMText` in `lib/source.ts` prints them in the markdown mirrors, both through
 * `sectionCards()`, so the page and its mirror cannot disagree.
 *
 * This module does not import `lib/source`, so `node --test` can load it.
 */

/** The slice of a Fumadocs page-tree node this module reads. */
export interface TreeNode {
  type: 'page' | 'folder' | 'separator';
  name?: unknown;
  url?: string;
  /** On a page, the path of its file. On a folder, an object this module does not read. */
  $ref?: unknown;
  index?: TreeNode;
  children?: TreeNode[];
}

export interface SectionCard {
  title: string;
  description?: string;
  href: string;
}

/** The frontmatter of the page at a URL, or nothing for a URL that is not a page of this site. */
export type PageInfo = (url: string) => { title: string; description?: string } | undefined;

/**
 * The generated cards of the section whose index page is at `pageUrl`, in sidebar order.
 *
 * @param tree The children of the page-tree root.
 * @param pageUrl The URL of the section's index page. That page gets no card.
 * @param pageInfo Looks up a page's frontmatter `title` and `description`.
 * @param authoredHrefs The `href` of each hand-written card. A generated card with one of them is
 *   dropped, so the hand-written card is the only one with that href.
 * @throws When `pageUrl` is not the index page of a sidebar folder.
 */
export function sectionCards(
  tree: readonly TreeNode[],
  pageUrl: string,
  pageInfo: PageInfo,
  authoredHrefs: readonly string[] = [],
): SectionCard[] {
  const section = findSection(tree, pageUrl);
  if (!section) {
    throw new Error(
      `<SectionCards> is on ${pageUrl}, which is not the index page of a sidebar folder. ` +
        'Use it only in the index.mdx of a folder that the sidebar shows, or write <Cards>.',
    );
  }
  const authored = new Set(authoredHrefs);
  return (section.children ?? []).flatMap((child) => {
    const card = cardOf(child, pageUrl, pageInfo);
    return card && !authored.has(card.href) ? [card] : [];
  });
}

function cardOf(node: TreeNode, pageUrl: string, pageInfo: PageInfo): SectionCard | undefined {
  if (node.type === 'separator') return undefined;
  if (node.type === 'page') return node.url === pageUrl ? undefined : pageCard(node, pageInfo);
  const index = indexOf(node);
  if (index) return pageCard(index, pageInfo);
  const first = firstPage(node);
  return first?.url
    ? { title: String(node.name), description: undefined, href: first.url }
    : undefined;
}

/** A page's frontmatter, or its sidebar name for an external link entry, which has no page. */
function pageCard(node: TreeNode, pageInfo: PageInfo): SectionCard | undefined {
  if (!node.url) return undefined;
  const info = pageInfo(node.url);
  return {
    title: info?.title ?? String(node.name),
    description: info?.description,
    href: node.url,
  };
}

/**
 * A folder's index page. Fumadocs sets `index` only when `meta.json` does not list the page; a
 * listed `"index"`, or one that `"..."` picks up, is an ordinary child.
 */
function indexOf(folder: TreeNode): TreeNode | undefined {
  return (
    folder.index ??
    folder.children?.find(
      (child) =>
        child.type === 'page' &&
        typeof child.$ref === 'string' &&
        /(^|\/)index\.mdx?$/.test(child.$ref),
    )
  );
}

function firstPage(folder: TreeNode): TreeNode | undefined {
  for (const child of folder.children ?? []) {
    const page = child.type === 'folder' ? (indexOf(child) ?? firstPage(child)) : child;
    if (page?.type === 'page') return page;
  }
  return undefined;
}

function findSection(nodes: readonly TreeNode[], pageUrl: string): TreeNode | undefined {
  for (const node of nodes) {
    if (node.type !== 'folder') continue;
    if (indexOf(node)?.url === pageUrl) return node;
    const found = findSection(node.children ?? [], pageUrl);
    if (found) return found;
  }
  return undefined;
}

/** `[title](href): description`, or the bold title when there is no link. */
export function cardLine(card: { title: string; href?: string; description?: string }): string {
  const head = card.href ? `[${card.title}](${card.href})` : `**${card.title}**`;
  return card.description ? `${head}: ${card.description}` : head;
}

const MARKER = /<!--section-cards (.*?)-->(\n?)/g;

/**
 * What `<SectionCards>` leaves in a page's stored markdown where its generated cards belong. The
 * remark plugin cannot see the sidebar, so `expandSectionCards` fills the list in later. The marker
 * carries the hand-written hrefs, which decide the generated cards to drop.
 */
export function sectionCardsMarker(authoredHrefs: readonly string[]): string {
  return `<!--section-cards ${JSON.stringify(authoredHrefs)}-->`;
}

/** Replaces each marker with the link list of the cards `generate` returns for its hrefs. */
export function expandSectionCards(
  markdown: string,
  generate: (authoredHrefs: string[]) => SectionCard[],
): string {
  return markdown.replace(MARKER, (_marker, hrefs: string, newline: string) => {
    const lines = generate(JSON.parse(hrefs) as string[]).map((card) => `* ${cardLine(card)}`);
    return lines.length > 0 ? lines.join('\n') + newline : '';
  });
}
