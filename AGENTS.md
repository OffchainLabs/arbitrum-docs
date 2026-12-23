# AGENTS.md

> **Machine-facing. Not written for humans, and not the canonical documentation.**
>
> This file is what Codex, and any other agent that reads `AGENTS.md`, sees first. It is a pointer,
> a guide to the shared documentation. Read [CLAUDE.md](CLAUDE.md) and the four human documents
> below for repository conventions. Edit the canonical documents first, then update the pointers
> and summaries here. The Next.js notice at the end is rewritten by `next dev`.

Arbitrum documentation portal on Next.js 16 and Fumadocs 16, with Tailwind 4 and TypeScript. English
MDX docs under `content/docs/`, served at `/<slug>`, deployed on Vercel.

## Read these first

1. [CLAUDE.md](CLAUDE.md): the agent-facing summary. Commands, the frontmatter contract, the rules
   that break a build or a page, and where things live.
2. [README.md](README.md): how to work on the docs.
3. [INTERNALS.md](INTERNALS.md): how the codebase works, and why.
4. [CONTRIBUTE.md](CONTRIBUTE.md): from a first edit to an open PR, with the component cheat-sheet
   and the gates to run before you push.
5. [STYLE-GUIDE.md](STYLE-GUIDE.md): the house prose rules. Read it before writing or editing any
   prose in `content/`.
6. [diagrams/AUTHORING.md](diagrams/AUTHORING.md): for any diagram work, from a raster or a
   description.

Fumadocs information comes from https://www.fumadocs.dev/llms.txt. Do not guess its APIs.

## Grounding rule

Grounding rule: State only what you read in a file, and cite it as `file:line`. Read the file before
you describe it. Do not infer file content from file names, paths, directory listings, docs,
comments, or other repos. If you did not read it, write "not verified" and name the check that would
settle it. Never use "likely", "probably", "presumably", or "appears to" for a claim you could
verify by reading.

## Commands

These commands come from `package.json`; see CLAUDE.md and README.md for the workflows.

```bash
pnpm install           # postinstall runs fumadocs-mdx, which regenerates .source/
pnpm dev               # pnpm install, pnpm clean (.next/, .source/), next dev on :3000
pnpm types:check       # fumadocs-mdx && next typegen && tsc --noEmit
pnpm test              # node --test over scripts/**/*.test.ts and eslint/**/*.test.ts, then vitest over lib/**/*.test.ts
pnpm test:browser      # Chromium interactions against a running production server; see README.md
pnpm build             # format:check, check-links, then next build
pnpm start             # serve the production build

# The other CI gates
pnpm audit             # no advisory in the lockfile beyond auditConfig.ignoreGhsas in pnpm-workspace.yaml
pnpm lint              # ESLint over content/: MDX that renders wrong, every <Var> and <Term> resolving, the page frontmatter schema
pnpm vars:check        # the announcement banner keys in content/vars.json are valid
pnpm references:check  # glossary ids are present and unique; no partial holding a <Term> is ESM-imported
pnpm contracts:check   # the two contract-address partials are current
pnpm gas-target:check  # the gas-target partial matches scripts/data/gas-target.json
pnpm faq:check         # the six FAQ partials match content/faq/*.json
pnpm check-links       # internal links and #fragments resolve
pnpm format:check      # prettier (pnpm format writes)

# By hand only
pnpm move-doc <from> <to> [--dry-run]  # move a page, rewrite links, update meta.json, add a redirect
pnpm nitro:check-release               # report a newer Nitro release and stale pins, verify paths; --to <tag> is the only writer
pnpm precompiles:generate              # precompile tables (:check compares)
pnpm contracts:fetch                   # contract-address snapshot from the parent chains and the Chain SDK repo; then contracts:generate
pnpm contracts:generate                # the two contract-address partials from the snapshot (:check compares)
pnpm cli:generate                      # Nitro CLI flags page (:check compares)
pnpm stylus:generate                   # Stylus by Example pages (:check compares)
pnpm edge-challenge:fetch              # BoLD challenge snapshot in public/data/
pnpm faq:fetch                         # FAQ snapshots from Notion (NOTION_TOKEN); then faq:generate
pnpm faq:generate                      # the six FAQ partials from the snapshots (:check compares)
pnpm gas-target:fetch                  # gas-target snapshot from ArbGasInfo over three public RPCs; then gas-target:generate
pnpm gas-target:generate               # the gas-target partial from the snapshot (:check compares)
```

## Skills

Codex skills live under `.agents/skills/`; Claude skills live under `.claude/skills/`.
The writer and brand skills are available at both paths. Keep their instructions in sync.

Contributors may use Claude, Codex, or both, with local configuration that references these
files. Preserve existing skills, hooks, assets, and environment files when updating guidance;
do not infer that a file is unused from the absence of tracked consumers. The retained Codex
hooks contain legacy paths and need to be checked against the contributor's local integration.
See [INTERNALS.md](INTERNALS.md#contributor-agent-setups).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
