# CLAUDE.md

> **Machine-facing. Not written for humans, and not the canonical documentation.**
>
> This file provides guidance to Claude Code (claude.ai/code) when working with code in this
> repository. It is tied to a specific commercial tool; parts of it are rewritten automatically by
> `next dev`.
>
> The canonical docs are [README.md](README.md) (how to work on the docs),
> [INTERNALS.md](INTERNALS.md) (how the codebase works, and why),
> [CONTRIBUTE.md](CONTRIBUTE.md) (how an outside contributor gets from zero to an open PR), and
> [STYLE-GUIDE.md](STYLE-GUIDE.md) (the house prose rules: plain language, words to replace,
> terminology, glossary linking). Humans should read those. **Read STYLE-GUIDE.md before writing or
> editing any prose in `content/`.**
>
> **Duplication here is expected and fine.** When the same material lives in several places, **edit
> INTERNALS.md first**, then mirror what agents need back here. The frontmatter contract, the
> include rules, the variable workflow, `move-doc` and the gate list live in three places (here,
> INTERNALS.md and CONTRIBUTE.md). Change one and check the other two.

Arbitrum documentation portal on Next.js 16 and Fumadocs 16, with Tailwind 4 and TypeScript. English
MDX docs under `content/docs/`, served at `/<slug>`, deployed on Vercel.

## Grounding rule

Grounding rule: State only what you read in a file, and cite it as `file:line`. Read the file before you describe it. Do not infer file content from file names, paths, directory listings, docs, comments, or other repos. If you did not read it, write "not verified" and name the check that would settle it. Never use "likely", "probably", "presumably", or "appears to" for a claim you could verify by reading.

## Commands

```bash
pnpm install           # postinstall runs fumadocs-mdx, which regenerates .source/
pnpm dev               # pnpm install, pnpm clean (.next/, .source/), next dev on :3000
pnpm types:check       # fumadocs-mdx && next typegen && tsc --noEmit
pnpm test              # node --test over scripts/**/*.test.ts and eslint/**/*.test.ts, then vitest over lib/**/*.test.ts (analytics consent); helper tests require python3 >=3.9
pnpm test:browser      # Chromium interactions against a running production server; see README.md
pnpm build             # format:check, check-links, then next build
pnpm start             # serve the production build

# The other CI gates
pnpm audit             # no advisory in the lockfile beyond auditConfig.ignoreGhsas in pnpm-workspace.yaml
pnpm lint              # ESLint over content/: the docs/* rules below, every <Var> and <Term> resolving, the page frontmatter schema
pnpm vars:check        # the announcement banner keys in content/vars.json are valid
pnpm references:check  # glossary ids are present and unique; no partial holding a <Term> is ESM-imported
pnpm contracts:check   # the two contract-address partials are current
pnpm gas-target:check # the gas-target partial matches scripts/data/gas-target.json
pnpm diagrams:check    # flows.generated.ts and the static SVGs match diagrams/
pnpm faq:check         # the six FAQ partials match content/faq/*.json
pnpm check-links       # internal links and #fragments resolve
pnpm format:check      # prettier (pnpm format writes)

# By hand only
pnpm move-doc <from> <to> [--dry-run]  # move a page, rewrite links, update meta.json, add a redirect
pnpm nitro:check-release               # report a newer Nitro release and stale pins, verify paths, incl. the Nitro flow widget's code links; --to <tag> is the only writer
pnpm precompiles:generate              # precompile tables (:check compares)
pnpm contracts:fetch                   # contract-address snapshot from the parent chains and the Chain SDK repo; then contracts:generate
pnpm contracts:generate                # the two contract-address partials from the snapshot (:check compares)
pnpm cli:generate                      # Nitro CLI flags page (:check compares)
pnpm stylus:generate                   # Stylus by Example pages (:check compares)
pnpm edge-challenge:fetch              # BoLD challenge snapshot in public/data/
pnpm faq:fetch                         # FAQ snapshots from Notion (NOTION_TOKEN); then faq:generate
pnpm faq:generate                      # the six FAQ partials from the snapshots (:check compares)
pnpm gas-target:fetch                 # gas-target snapshot from ArbGasInfo over three public RPCs; then gas-target:generate
pnpm gas-target:generate              # the gas-target partial from the snapshot (:check compares)
pnpm diagrams:generate                # flows.generated.ts and public/img SVGs from diagrams/ (:check compares)
```

CI (`.github/workflows/ci.yml`) runs the gates in one job, then `pnpm build` plus
`scripts/static-docs-http.test.ts` against the running build in a second. There is no pre-commit
hook. `upstream-refresh.yml` runs `nitro:check-release` and `precompiles:generate` on Mondays and
opens a PR that gets no CI run of its own. `faq-refresh.yml` does the same on Mondays for the Notion FAQ snapshots,
`gas-target-refresh.yml` for the gas-target snapshot, and `contract-addresses-refresh.yml` for the
contract-address snapshot.

## Frontmatter contract

`arbitrumPageSchema` in `lib/page-schema.ts` extends the Fumadocs page schema; `source.config.ts`
applies it to the `docs` collection. Required: `title` and `description` (both trimmed, not empty).
Optional: `sidebar_label`, `content_type`, `author`, `sme`,
`third_party_content_owner` (the third-party maintainer's GitHub username), `target_audience`,
`user_story`. The last two are authoring metadata; preserve existing values. `content_type`
is one of `how-to | concept | quickstart | tutorial | reference | troubleshooting | faq`. A missing
required field or an out-of-enum value fails `pnpm lint` (rule `docs/frontmatter-schema`) and the build. There is no
`draft` or date field; last-modified dates come from git. Partials and glossary
entries do not carry this contract.

## Rules that break a build or a page

- **Fumadocs information comes from https://www.fumadocs.dev/llms.txt.** Do not guess its APIs.
- **`.source/` is generated.** Never hand-edit it; run `pnpm types:check`.
- **Both collections are `dynamic`.** A page compiles on first request; `body`, `toc` and
  `lastModified` come from `await page.data.load()`, a glossary body from `await entry.load()`.
  No top-level `import`/`export` in MDX (`pnpm lint` rule `docs/esm-in-page`; the build does not
  reject one) and no relative image path. In `next dev`, a partial or `{var:…}` edit does not
  reach an already compiled page: edit any page, or restart.
- **Node 26 only** (`>=26.13 <27`), pnpm 10. Run `nvm use 26`; never bypass `engines`. Every script
  is TypeScript run directly by Node, and a relative import carries its `.ts` extension.
- **Never use `next/font/google`.** Fonts are self-hosted in `public/fonts/` and loaded with
  `next/font/local`, so the build never fetches. `pnpm test` greps for the import.
- **Never import `lib/source` from a client component**, directly or through a module that imports
  it. It pulls the compiled collection into the browser bundle. `pnpm test` walks the imports of
  every `'use client'` module.
- **A `<Var>` does not evaluate inside a fenced block or inline code.** It ships as the literal tag
  (ESLint rule `docs/var-in-code`). In a link destination or `href`, write `{var:name}` instead
  (rule `docs/var-in-link`). A `{var:name}` in prose fails the build.
- **A remote markdown image renders broken.** Commit it under `public/img/`, or write
  `<ImageZoom><img src="https://…" alt="…" /></ImageZoom>` (rule `remote-image`).
- **Callouts are `<Callout type="info|warn|error|idea|success">`.** A Docusaurus `:::` line renders
  as text (rule `docusaurus-directive`); another type fails `callout-type`; markdown in `title`
  prints literally (`markdown-in-title`); a one-line Callout glued to the next paragraph breaks
  hydration (`block-component-in-paragraph`). Put a Callout on its own lines.
- **Docusaurus habits fail `pnpm lint`.** `@@name@@` (`docusaurus-var-token`),
  `<a data-quicklook-from>` (`quicklook-anchor`), any top-level `import`/`export`
  (`esm-in-page`), a JSX tag that `components/mdx.tsx` does not register (`unknown-component`),
  and `defaultValue={null}` on `<Tabs>` (`tabs-null-default`).
- **A `<Term>` works inside a partial.** Includes are spliced at build time. `references:check`
  rule R3 only forbids ESM-importing such a partial, which no component does. An id with no
  glossary entry fails `pnpm lint` (rule `docs/unknown-term`).
- **No link in a heading, and no `<tr>` directly in `<table>`.** Both break React hydration (rules
  `link-in-heading`, `tr-in-table`).
- **A plain `.css` import in a component registered in `components/mdx.tsx` adds a render-blocking
  stylesheet to every docs page.** Use Tailwind utilities or `app/global.css`, or put the component
  behind `next/dynamic` like the widgets in `components/widgets/`. A docs page loads three
  stylesheets.
- **`types:check` checks TypeScript; `pnpm lint` validates page metadata and MDX shape.** Neither
  proves the render. Open changed pages on
  `http://localhost:3000`; on `127.0.0.1` React does not hydrate.

## Where things live

- **Content lint.** `eslint.config.ts` and `eslint/`: `language.ts` parses MDX into the mdast tree
  the site compiles and offers it to ESLint; `rules/` holds one file per `docs/*` rule;
  `plugin.ts` registers them. The whole-repo checks (`check-links`, `references:check` R1/R3/R4,
  `vars:check`, the sidebar test) stay scripts, since ESLint lints one file at a time.
- **Pipeline.** `source.config.ts` (collections), `lib/page-schema.ts` (the frontmatter schema),
  `lib/source.ts` (the single `loader()`, over `collections/dynamic`),
  `app/(docs)/[...slug]/page.tsx` (every page, prerendered, `dynamicParams = false`). MDX options
  are in `lib/mdx-options.ts`; `lib/llms-markdown.ts` decides how each component reads in the
  markdown mirrors.
- **Sidebar.** `meta.json` files only. The nine section folders set `"root": true`; `sidebar_label`
  renames a page. Never write a `[Label](/section/page)` link entry for a page in this repo; use a
  `"../path"` entry. `scripts/sidebar.test.ts` checks the tree.
- **Section landing pages.** A section's `index.mdx` holds `<SectionCards />`, never a hand-written
  `<Cards>` list. It renders one card per direct sidebar child (frontmatter `title` and
  `description`), in `meta.json` order. To change the cards, edit `meta.json`. Put a `<Card>`
  inside `<SectionCards>` for a page that has no generated card (a page outside the section, or a
  page in a subfolder with no `index.mdx`); it replaces a generated card with the same `href`.
  `lib/section-cards.ts` computes the list for the page and the markdown mirrors.
  Five curated pages keep `<Cards>` (`CURATED_LANDING_PAGES` in `scripts/sidebar.test.ts`, which
  fails on any other `index.mdx` with `<Cards>` or without `<SectionCards>`).
- **Partials.** `content/partials/`, included with `<include cwd>content/partials/…</include>`
  from a page and file-relative from another partial. Write links inside a partial root-absolute;
  `check-links` checks those and reports a missing include with its line. Generated partials are
  `precompile-tables/`, the two contract-address partials, the gas-target partial, and the six FAQ
  partials; edit their generators.
- **Variables.** `content/vars.json`; no schema edit is needed to add a key. `docsRepositoryUrl`
  and `docsRepositoryBranch` are this repo's own GitHub identity, read by `gitConfig`.
  The canonical branch is `master`, including after migration. Keep the variable and PR
  template links aimed at `master`, regardless of the current development branch.
- **Components.** `components/mdx.tsx` is the registry. Its `a` override wraps resolvable internal links in
  `components/LinkPreview`, a mouse-only hover card fed by `/preview/<slug>/preview.json`.
- **Redirects.** `redirects.config.ts`, hand-maintained. Never hand-edit between the
  `AUTO-GENERATED` markers. `move-doc` appends one entry and touches no other; `pnpm test` names any
  entry left chaining, and fails when a URL in `scripts/data/master-routes.json` is neither a page
  nor a redirect source. `next.config.ts` derives a `.md` twin for every entry that lands on a
  documentation page; never hand-write one. It then groups exact aliases with the same destination
  and permanence through `lib/compact-redirects.ts` to reduce Next's custom route count. Keep editing
  individual entries. Former canonical Docusaurus page routes, published files and this site's
  moved URLs use `permanent: true`; `/welcome/get-started` keeps master's 308. Other legacy
  aliases use `permanent: false`. See [INTERNALS.md](INTERNALS.md#redirects) for the full rule.
- **Routing.** `next.config.ts` rewrites `/<slug>.md` and `/index.md` to the `/llms.mdx/` mirror
  and sets the response headers from `lib/http-headers.ts` (security headers, report-only CSP,
  `Link` on `/`, CORS on the markdown surface). The `og/` and `llms.mdx/` routes have
  `dynamicParams = false`. `app/preview/` serves the static link-preview JSON, untracked and without
  CORS. `proxy.ts` rewrites a page URL to its mirror when `Accept` prefers `text/markdown`
  (`lib/markdown-negotiation.ts`), and records PostHog `llms_file_fetched` events, in production.
- **Analytics consent.** CookieYes (`components/analytics/cookie-consent.tsx`, keyed by
  `NEXT_PUBLIC_COOKIEYES_ID`) owns the banner. `lib/analytics-consent.ts` reads consent by banner
  law; `lib/posthog-consent.ts` and `lib/hubspot.ts` gate PostHog and HubSpot on it, in production
  only. Never import `posthog-js` elsewhere or call `posthog.capture` directly: send browser events
  through `captureConsentedPosthogEvent` (or `captureNotFoundEvent` for the 404 report). Add
  `ph-no-capture` to any element that renders visitor input. The suites in `lib/*.test.ts` run on
  vitest with the real SDK. See [INTERNALS.md](INTERNALS.md#analytics).
- **Site URL.** Absolute URLs come from `getSiteUrl()` in `lib/shared.ts`, which throws in a
  production build without `NEXT_PUBLIC_SITE_URL`.
- **Theme.** `app/global.css` only. Tokens are `--color-fd-*`, built on the `--color-arbitrum-*`
  palette; never `--ifm-*`. Breakpoints are Tailwind's plus `nav-sm`. The navbar selectors depend on Fumadocs' header DOM. PostCSS
  config lives in `package.json`.
- **Generated pages.** `content/docs/stylus/stylus-by-example/` and
  `content/docs/run-a-node/nitro/cli-flags-reference.mdx`. Change their generators, not the pages.
  The six `content/partials/_troubleshooting-*-partial.mdx` come from `content/faq/*.json`; edit them in Notion.
  `components/widgets/FlowDiagram/flows.generated.ts` and the SVGs named by a flow's `svg:` key
  (`public/img/haw-transaction-lifecycle.svg`) come from `diagrams/`; edit `diagrams/project.yaml`,
  `diagrams/theme.yaml`, `diagrams/parts.yaml` and `diagrams/flows/*.md`, then run
  `pnpm diagrams:generate`. The widget code holds no content and no colour literal (`pnpm test`
  checks): labels, colours, repos, finality and card text come from `PROJECT` in that file, built
  from `diagrams/project.yaml`, and the shared colours and font from `THEME`, built from
  `diagrams/theme.yaml`. A page renders a flow with
  `<FlowDiagram flow="<key>" />`. The widget is a plain SVG at the fixed positions in the flow's
  `map:` header, rendered on the server; there is no React Flow or ELK. A step zooms the map with a CSS transform on
  `[data-map-zoom]` (`FlowDiagram/zoom.ts`), never by changing the SVG's size or `viewBox`. `pnpm diagrams:generate`
  fails when two things on a map collide, using the text sizes in `FlowDiagram/mapMetrics.ts`.
  Every widget step needs a `summary:`. From 1280px such a page shows no table of contents, and the
  diagram takes its column (`[data-flow-diagram]` in `app/global.css`). The map and step layout,
  and full screen (which fits the screen and keeps every part of the widget), are the
  `[data-flow-map]` and `[data-full-screen]` rules there; check a change at phone, tablet and
  1440×900 sizes. A `groups` entry in `project.yaml` can carry a `logo` (a `<path>`-only SVG under
  `diagrams/`) drawn in place of `short`. For any new diagram, from
  a raster or a description, follow [diagrams/AUTHORING.md](diagrams/AUTHORING.md).

Details for each are in [INTERNALS.md](INTERNALS.md).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
