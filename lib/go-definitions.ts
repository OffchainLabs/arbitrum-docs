/**
 * Copies Go declarations out of gofmt-formatted source, for the "Go definition" panel of the
 * JSON-RPC reference. Throws when a declaration is missing, so a renamed method fails the run.
 */

/**
 * The signature of method `name` on `receiver`, without its body. The parameters are on the
 * `func` line, or one per line when gofmt split them.
 */
export function goMethodSignature(source: string, receiver: string, name: string): string {
  const params = '(?:.*|\\n(?:\\t.*\\n)+\\).*)';
  const pattern = new RegExp(`^func \\(\\w+ \\*?${receiver}\\) ${name}\\(${params}\\{$`, 'm');
  const match = pattern.exec(source);
  if (!match) throw new Error(`no method ${receiver}.${name} in the Go source`);
  return match[0].replace(/ \{$/, '');
}

export type GoMethod = { name: string; line: number };

/**
 * The exported methods on `receiver`, in source order, with the 1-based line of each `func`.
 * go-ethereum's RPC server serves each.
 */
export function goExportedMethods(source: string, receiver: string): GoMethod[] {
  const pattern = new RegExp(`^func \\(\\w+ \\*?${receiver}\\) ([A-Z]\\w*)\\(`, 'gm');
  return [...source.matchAll(pattern)].map((match) => ({
    name: match[1] as string,
    line: source.slice(0, match.index).split('\n').length,
  }));
}

/** Where a JSON-RPC method found in the Go source is defined. */
export type FoundMethod = { file: string; line: number; url: string };

export type InventoryChanges = {
  added: ({ id: string } & FoundMethod)[];
  /** `published`: the reference has a page for it (METHODS); otherwise it was in UNDOCUMENTED. */
  removed: { id: string; published: boolean }[];
};

/**
 * Compares the JSON-RPC methods `found` in Nitro with the reference: the methods it neither
 * documents nor leaves out on purpose, and the entries Nitro no longer has. Both sorted by id.
 */
export function methodInventoryChanges(
  found: Map<string, FoundMethod>,
  documented: Set<string>,
  undocumented: Set<string>,
): InventoryChanges {
  const added = [...found]
    .filter(([id]) => !documented.has(id) && !undocumented.has(id))
    .map(([id, where]) => ({ id, ...where }));
  const removed = [...documented, ...undocumented]
    .filter((id) => !found.has(id))
    .map((id) => ({ id, published: documented.has(id) }));
  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  return { added: added.sort(byId), removed: removed.sort(byId) };
}

const SPEC_PATH = '`content/openapi/arbitrum-json-rpc.json`';
const SCRIPT_PATH = '`scripts/extract-go-definitions.ts`';

function changedMethodLines({ added, removed }: InventoryChanges, tag: string): string[] {
  const lines: string[] = [];
  if (added.length > 0) {
    lines.push('', `### Added in Nitro ${tag} (${added.length})`, '');
    for (const m of added) lines.push(`- \`${m.id}\`: [${m.file}:${m.line}](${m.url})`);
  }
  if (removed.length > 0) {
    lines.push('', `### Removed in Nitro ${tag} (${removed.length})`, '');
    for (const m of removed) {
      const status = m.published
        ? 'it has a page in the reference'
        : 'it was listed as not documented';
      lines.push(`- \`${m.id}\`: ${status}`);
    }
  }
  return lines;
}

const PAGES_DIR = 'content/docs/json-rpc-spike';

function removedStepLines(removed: InventoryChanges['removed']): string[] {
  const pages = removed.filter((m) => m.published).map((m) => `\`${PAGES_DIR}/${m.id}.mdx\``);
  const lines: string[] = [];
  if (pages.length > 0) {
    lines.push(
      '',
      '**For a removed method that has a page:**',
      '',
      `1. Remove it from ${SPEC_PATH} and from \`METHODS\` in ${SCRIPT_PATH}.`,
      `2. Delete its page: ${pages.join(', ')}. The generator never deletes a page.`,
      '3. Add a redirect for the page URL in `redirects.config.ts`, after the `AUTO-GENERATED` ' +
        'block (see INTERNALS.md#redirects).',
      '4. Run `pnpm check-links` and remove the links it reports to the deleted page.',
    );
  }
  if (removed.some((m) => !m.published)) {
    lines.push(
      '',
      `**For a removed method that had no page:** remove it from \`UNDOCUMENTED\` in ${SCRIPT_PATH}.`,
    );
  }
  return lines;
}

function whatToDoLines({ added, removed }: InventoryChanges): string[] {
  const lines = ['', '### What to do'];
  if (added.length > 0) {
    lines.push(
      '',
      '**For an added method that needs a page:**',
      '',
      `1. Add the method to ${SPEC_PATH}. Copy a method in the same namespace as a starting point.`,
      `2. Add its entry to \`METHODS\` in ${SCRIPT_PATH}.`,
      '',
      '**For an added method that the docs will not cover:** add it to `UNDOCUMENTED` in ' +
        `${SCRIPT_PATH}, with a comment that says why.`,
    );
  }
  return [...lines, ...removedStepLines(removed)];
}

/**
 * The message for a content editor when Nitro `tag` adds or removes JSON-RPC methods: what
 * changed, where, and how to finish the bump. Markdown, for both the log and the run summary.
 */
export function inventoryFailureMessage(changes: InventoryChanges, tag: string): string {
  return [
    `## The Nitro ${tag} bump stopped: the JSON-RPC methods changed`,
    '',
    `Nitro ${tag} has JSON-RPC methods that the docs do not list, or no longer has methods that ` +
      'the docs list. The bump PR was not opened, and no generated page was updated.',
    ...changedMethodLines(changes, tag),
    ...whatToDoLines(changes),
    '',
    '### Finish the bump',
    '',
    '1. Run `node scripts/generate-openapi-spike.ts` and commit what it writes: the method ' +
      'pages and `meta.json`. Do not use `pnpm json-rpc:generate` here. It reads Nitro at the ' +
      'current release, so it stops on these changes.',
    '2. Merge those changes into `master`.',
    `3. Run the **Nitro bump** workflow again with version \`${tag}\`.`,
    '',
    '### Test locally first (optional)',
    '',
    'Commit your edits first. Both commands rewrite generated files, and the first one calls the ' +
      'GitHub API more often than it allows without a token.',
    '',
    '```bash',
    `GITHUB_TOKEN=$(gh auth token) pnpm nitro:check-release --to ${tag}`,
    'pnpm json-rpc:generate',
    'git restore .',
    '```',
    '',
    'The last command discards what the test changed. The workflow makes those changes itself.',
  ].join('\n');
}

/** The full `type <name> struct { … }` declaration. */
export function goStructType(source: string, name: string): string {
  const start = new RegExp(`^type ${name} struct \\{$`, 'm').exec(source);
  if (!start) throw new Error(`no struct type ${name} in the Go source`);
  const end = source.indexOf('\n}', start.index);
  if (end === -1) throw new Error(`struct type ${name} has no closing brace`);
  return source.slice(start.index, end + 2);
}

/** The 1-based line of the first occurrence of `text` in `source`. */
export function lineOf(source: string, text: string): number {
  const index = source.indexOf(text);
  if (index === -1) throw new Error(`text not found in the Go source: ${text.slice(0, 60)}`);
  return source.slice(0, index).split('\n').length;
}
