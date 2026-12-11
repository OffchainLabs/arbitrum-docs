# INTERNALS

How the Arbitrum docs portal works, and why it is built the way it is. For how to work on the docs,
see [README.md](README.md). For the path from a first edit to an open PR, see
[CONTRIBUTE.md](CONTRIBUTE.md). For the prose rules, see [STYLE-GUIDE.md](STYLE-GUIDE.md).

## Contents

- [What Fumadocs is](#what-fumadocs-is)
- [Coming from Docusaurus](#coming-from-docusaurus)
- [The pipeline](#the-pipeline)
- [`source` is a choke point](#source-is-a-choke-point)
- [The frontmatter contract](#the-frontmatter-contract)
- [Last modified dates](#last-modified-dates)
- [The sidebar and its roots](#the-sidebar-and-its-roots)
- [Page metadata](#page-metadata)
- [Partials](#partials)
- [Global variables](#global-variables)
- [Glossary and inline references](#glossary-and-inline-references)
- [Custom MDX components](#custom-mdx-components)
- [Diagram sources](#diagram-sources)
- [Page weight and what loads late](#page-weight-and-what-loads-late)
- [Theme](#theme)
- [Redirects](#redirects)
- [Routing and `proxy.ts`](#routing-and-proxyts)
- [Static routing at the site root](#static-routing-at-the-site-root)
- [Analytics](#analytics)
- [Scripts are TypeScript, run by Node](#scripts-are-typescript-run-by-node)
- [The gates](#the-gates)
- [What nothing catches](#what-nothing-catches)
- [Contributor agent setups](#contributor-agent-setups)

## What Fumadocs is

Fumadocs is a set of libraries on top of a Next.js App Router app that we own. There is no
`fumadocs build`, no plugin system and no theme to eject from. `pnpm dev` runs `pnpm install`, then
`pnpm clean` (deletes `.next/` and `.source/`), then `next dev`: the same sequence as master's
`yarn start`, so the first page compiles cold on every start. Both collections are `dynamic`
(see [The pipeline](#the-pipeline)), so that first page compiles its own MDX and the glossary
entries it cites, not every file under `content/`. Every route under `app/` is ordinary
Next code. We get full control, and in exchange we own the pieces a
monolithic docs framework would supply. Most of this document describes those pieces.

| Package         | Responsible for                                                          |
| --------------- | ------------------------------------------------------------------------ |
| `fumadocs-core` | The headless engine: the loader, the page tree, search, TOC, MDX plugins |
| `fumadocs-mdx`  | The content source: compiles MDX into typed collections in `.source/`    |
| `fumadocs-ui`   | The theme: the notebook docs layout, tabs, accordions, callouts, images  |

Fumadocs' own reference is <https://www.fumadocs.dev/llms.txt>. Read it rather than guessing at an
API.

Four concepts carry the site:

- **Collections.** A typed set of content files, declared in `source.config.ts`. Each has a `dir`
  and a Zod schema every file's frontmatter must satisfy. This repo declares two: `docs` (routed)
  and `glossary` (reference entries).
- **The loader.** `loader()` turns a compiled collection into the `source` object the rest of the
  app queries: `getPage(slug)`, `getPages()`, the page tree, and URLs derived from `baseUrl`.
- **The page tree.** The structure behind the sidebar, breadcrumbs and previous/next links, built
  from the directory layout and the `meta.json` in each directory.
- **The catch-all route.** `app/(docs)/[...slug]/page.tsx` renders every docs article. Adding an
  `.mdx` file creates a route with no wiring.

A slug is the file path minus the extension, with a trailing `index` dropped:
`content/docs/stylus/quickstart.mdx` serves at `/stylus/quickstart`. The `content/docs` directory
stores content; its name contributes no URL prefix.

The action row under a page's title holds the copy-markdown button, the view-options menu (with the
edit link) and `RequestUpdateLink`, which opens a prefilled GitHub issue.

## Coming from Docusaurus

Most of the team knows the Docusaurus site this one replaced. These are the differences that cause
mistakes:

| Docusaurus                                                           | Here                                                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `docusaurus.config.js`, presets, plugins                             | `next.config.ts` and `source.config.ts`; no plugin system                                               |
| `sidebars.js`, one global file                                       | A `meta.json` per directory                                                                             |
| `sidebar_position`, `displayed_sidebar` frontmatter                  | The `pages` array in `meta.json`, and the `root: true` folder the file sits in                          |
| `user_story`, `target_audience`, `last_reviewed` frontmatter         | Dropped; the schema strips unknown keys silently                                                        |
| Swizzling a theme component                                          | Edit the component; it is our code                                                                      |
| `onBrokenLinks: 'throw'`                                             | Nothing built in, so `pnpm check-links` supplies it                                                     |
| `02-foo/bar` serves at `/foo/bar`                                    | The numeric prefix stays in the slug                                                                    |
| `:::note`, `:::caution`, `:::info` admonitions                       | `<Callout type="info\|warn\|error\|idea\|success">` on its own lines (`docusaurus-directive`)           |
| `<a data-quicklook-from="id">text</a>`                               | `<Term id="id">text</Term>` (`quicklook-anchor`)                                                        |
| `@@varName@@` preprocessing                                          | `<Var name="…" />` in prose, `{var:name}` in a URL, see [Global variables](#global-variables)           |
| `import Partial from '@site/docs/partials/_x.mdx'` and `<Partial />` | `<include cwd>content/partials/_x.mdx</include>` (`esm-in-page`)                                        |
| `import Tabs from '@theme/Tabs'` and `<TabItem value label>`         | `<Tabs items={[…]}>` and `<Tab value>`; nothing is imported                                             |
| `<details>`                                                          | `<Accordions><Accordion title="…">`                                                                     |
| `className="img-600px"` on an image                                  | One prose cap (600px) in `app/global.css`, with a `data-wide` escape, see [Image sizing](#image-sizing) |
| Client-redirects plugin plus `vercel.json`                           | Next `redirects()` only, see [Redirects](#redirects)                                                    |

## The pipeline

Read `source.config.ts`, `lib/source.ts` and `app/(docs)/[...slug]/page.tsx` together. Nothing else
reads the `docs` collection. The `glossary` collection has one reader, `lib/references.ts`.

1. `fumadocs-mdx` scans `content/docs/**` and `content/glossary/**` and emits the `.source/`
   collections. Both collections set `dynamic: true`, so `.source/dynamic.ts` lists each file with
   its parsed frontmatter and nothing imports the MDX: a page compiles on first request, in the
   server, through the same `buildMDX` and plugins as the bundler path
   (`fumadocs-mdx/runtime/dynamic.js`). Under `next dev` the first page therefore waits for its own
   MDX, not for every file; `next build` still prerenders every page. The frontmatter schema
   (`arbitrumPageSchema` in `lib/page-schema.ts`, applied by the `docs` collection in
   `source.config.ts`) runs when the index is generated. `pnpm lint` runs the same
   schema offline (ESLint rule `docs/frontmatter-schema`, `eslint/rules/frontmatter-schema.ts`).
2. `lib/source.ts` imports `docs` from `collections/dynamic` and runs `loader()` over it with the
   Lucide icons plugin and exports `source`.
3. Route handlers read `source`. `page.data` holds the frontmatter; `body`, `toc` and
   `lastModified` come from `await page.data.load()`, which compiles once per process and caches.
   The docs page renders pages; the `llms.txt`, `llms-full.txt`, `llms.mdx/`, `og/` and sitemap
   routes derive from the same object. `getText('processed')` loads the same way.

Dynamic mode supports neither a top-level `import` or `export` in an MDX page nor a relative
image path (`./image.png`); components come from the registry in `components/mdx.tsx` and images
from `public/`. Nothing in the build rejects an import: the compiled body runs as a function, so
an import becomes a runtime `import()` from the page's directory. A relative one fails at request
time with "Cannot find module"; a package import resolves through the repo's `node_modules` and
renders, untraced by the bundler. `pnpm lint` rule `docs/esm-in-page` is the gate.

Because `.source/dynamic.ts` imports `source.config.ts`, the plugins in `lib/mdx-options.ts` are
bundled into the server. Two consequences in `lib/var-links.ts`: `VARS_PATH` is derived from
`import.meta.url` as a string (Turbopack rewrites `new URL('…', import.meta.url)` into a static
asset), and the read in `readVars` carries `turbopackIgnore` (a variable path otherwise makes
Turbopack trace the whole project, `public/` included, into every server function). The server
never reads the file in production: every page and mirror is prerendered.

Hot reload under `next dev` follows the same cache. An edit to a page changes its hash in
`.source/dynamic.ts`, Turbopack re-evaluates that module, and every page recompiles on its next
request. An edit to a partial or to `content/vars.json` changes no hash, and the runtime compile
records no dependencies (`compilerOf(file)` is undefined on that path), so a page already
compiled keeps the old include and the old `{var:…}` link destinations until a page under
`content/docs/` changes or the server restarts. `<Var>` in prose still updates: the component
reads `@/content/vars` at render time.

`.source/` is generated by `postinstall`, `types:check` and the build. Never hand-edit it.

MDX options live in `lib/mdx-options.ts`, shared by the site and by `check-links`, so anchor
validation sees the transforms the reader gets. The remark plugins are `remark-math` (with
`rehype-katex`), `remarkVarLinks` (see [Global variables](#global-variables)),
`remarkStripMdxComments`, which removes `{/* … */}` comments, and `remarkLlmsMarkdown`, which
turns the site's components into markdown for the mirrors (see
[Routing and `proxy.ts`](#routing-and-proxyts)). Comments never reach the HTML, but the markdown
mirrors are sliced from the authored source, which prints a removed node unless the plugin also
records the removal (see [`source` is a choke point](#source-is-a-choke-point)). A comment inside
a fence or an inline code span is not an expression node and is served as written. Generators that
depend on a marker comment read the raw `.mdx` file from disk.

## `source` is a choke point

Seven files under `app/` import `source`: the docs page and layout, the `llms.txt`,
`llms-full.txt`, `llms.mdx` and `og` routes, and the sitemap. The rules around it:

- `docs.toFumadocsSource()` is the only adapter for `.source/`. Never build a second read path.
- `baseUrl` is an argument to the single `loader()` call. A second loader would restate it and let
  page URLs drift.
- Helpers are typed `(typeof source)['$inferPage']`, so a schema edit re-types every consumer.
- URL derivation lives next to `source` (`getPageImage`, `getPageMarkdownUrl`, `getLLMText`), not
  in routes.
- `postprocess.includeProcessedMarkdown` on the collection is what makes
  `page.data.getText('processed')` work. Remove it and the `llms-full.txt` and `llms.mdx` routes
  break. `llms.txt` only lists pages and does not read their text. Behind the option, Fumadocs'
  `remarkLLMs` runs after the plugins in `lib/mdx-options.ts` and slices the authored source by
  node position. A plugin that only mutates or removes a node leaves the mirror unchanged, so
  `remarkLlmsMarkdown` (`lib/llms-markdown.ts`), `remarkVarLinks` and `remarkStripMdxComments`
  record their edits with `replaceSource()` from `fumadocs-core/mdx-plugins/stringifier`.
- **Server only.** Never import `lib/source`, `lib/references`, or a module that imports either,
  from a client component. They reach `collections/dynamic`, which reads and compiles files on the
  server; `scripts/lib/client-imports.test.ts` fails on such a chain.

## The frontmatter contract

`arbitrumPageSchema` in `lib/page-schema.ts` extends the Fumadocs page schema, and the `docs`
collection in `source.config.ts` applies it (the schema has its own module because
`source.config.ts` may only export collections):

| Field                       | Rule                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `title`                     | Required, trimmed, not empty                                                                          |
| `description`               | Required, trimmed, not empty                                                                          |
| `sidebar_label`             | Optional; replaces the title as the page's sidebar name                                               |
| `content_type`              | Optional; one of `how-to`, `concept`, `quickstart`, `tutorial`, `reference`, `troubleshooting`, `faq` |
| `author`, `sme`             | Optional strings                                                                                      |
| `third_party_content_owner` | Optional string; GitHub username of the designated third-party content maintainer                     |
| `target_audience`           | Optional string describing the intended readers and their assumed knowledge                           |
| `user_story`                | Optional string describing the reader's goal and why it matters                                       |

A missing title or description, or a `content_type` outside the enum, fails `pnpm lint` (rule
`docs/frontmatter-schema`) and the build. `types:check` does not validate every page's frontmatter. Nothing renders
`content_type`; it is an editorial label kept to one enum so values stay
comparable. Partials and glossary entries do not carry this contract.

`target_audience` and `user_story` are authoring metadata, preserved in parsed page data for
writers and reviewers. They do not render on the page and are not required for a valid page.

## Last modified dates

The `lastModified` option on the `docs` collection makes `fumadocs-mdx` read each file's date from
git. The docs page prints it as "Last updated on …", the sitemap emits it as `<lastmod>`, and page
metadata emits it as `article:modified_time`. It is not frontmatter, so never add a date field to a
page. It is resolved when the page compiles, so it sits behind `await page.data.load()`; the
sitemap loads every page to read it.

The option is gated by `hasFullGitHistory()` in `source.config.ts`. A shallow clone reports its
oldest commit as having added every file, which would stamp most pages with one wrong date, so a
shallow checkout resolves no dates at all. Two consequences:

- **Vercel clones shallow**, so production shows no dates until `VERCEL_DEEP_CLONE=true` is set in
  the project's environment variables.
- **CI checks out shallow**, so the HTTP smoke suite never sees a date and asserts only that the
  metadata tag and the visible line agree.

Never express the fallback as `lastModified: false`. The generated type carries the field only
while the option is truthy, so `false` deletes it and the docs page fails `types:check`. The guard
chooses between `true` and a resolver that returns `undefined`.

Dates are formatted in UTC, so a prerendered page reads the same wherever it was built.

## The sidebar and its roots

**The sidebar is the directory tree, ordered by `meta.json`.** Nothing else decides it.

- Each of the nine sections is a top-level directory under `content/docs` whose `meta.json` sets
  `"root": true`. The navbar (`lib/layout.shared.tsx`) links into each section. Two entries do
  not point at a landing page: Stylus goes to `stylus/quickstart`, and the Build menu carries an
  extra entry for `build-decentralized-apps/machine-payments-protocol`.
- `tabs={false}` in `app/(docs)/layout.tsx` turns off the root switcher. Fumadocs resolves the current
  URL to its node in the tree and renders the nearest `root: true` folder above it. A page outside
  every root folder gets the whole tree.
- A subdirectory is a collapsible group titled by its own `meta.json`. Its `index.mdx` opens when a
  reader clicks the group name.
- The `pages` array orders entries. It takes basenames, subdirectory names, paths into other
  directories such as `"../chain-info"` (which place a page without moving it), `"...name"` to
  inline a subdirectory, `"..."` for everything not yet listed, `"---Heading---"` separators and
  `external:[Label](https://…)` links. CONTRIBUTE.md has the writer's version.
- A page's sidebar name is its `sidebar_label`, else its `title`. The one page-tree transformer in
  `lib/source.ts` applies `sidebar_label`.
- The footer under every section tree pins Chain info, Glossary and Contribute
  (`components/sidebar-resource-links.tsx`, links from `sidebarResourceLinks` in `lib/shared.ts`).
  It sits outside the page tree, so it cannot claim a page for another section.

**Never write a `[Label](/section/page)` link entry for a page in this repo.** It puts the page on a
second node, and the reader lands in whichever section Fumadocs finds first. Use a path entry.

`scripts/sidebar.test.ts` builds the real tree with Fumadocs' loader and fails when a page is on no
node, on more than one, or outside every root folder. The root overview (`content/docs/index.mdx`)
is excluded with `!index`: it supplies `/index.md` and the LLM overview, while the homepage owns
HTML at `/`. It runs under `pnpm test`.

### Section landing pages

The `index.mdx` of a section holds `<SectionCards />`, not a hand-written `<Cards>` list. The
component reads the page tree and renders one card for each direct sidebar child of the section,
in sidebar order. The `meta.json` files are the one place that decides the cards and their order.

- A page gets a card with its frontmatter `title` and `description`. The card does not use
  `sidebar_label`.
- A folder with an `index.mdx` gets the card of that page. A folder with no `index.mdx` gets a card
  with its sidebar name, no description, and a link to its first page.
- An `external:[Label](https://…)` entry gets a card with its label. A separator and the section's
  own index page get no card.
- A `<Card>` written inside `<SectionCards>…</SectionCards>` renders after the generated cards. Use
  one for a page that has no generated card: a page outside the section, or a page in a subfolder
  that has no `index.mdx`. A hand-written card replaces the generated card that has the same
  `href`, so one can also change the title or description of a card. The card of a subfolder with
  no `index.mdx` has the `href` of the first page of that subfolder.

`sectionCards()` in `lib/section-cards.ts` computes the list. It imports nothing from
`lib/source`, so `scripts/lib/section-cards.test.ts` tests it on a fixture tree.
`getSectionCards()` in `lib/source.ts` calls it with the real tree, for the page and for the
markdown mirrors. `<SectionCards>` on a page that is not the index page of a sidebar folder throws,
which fails the build.

Five landing pages keep hand-written `<Cards>`: `get-started`, `stylus`, `oracles`,
`third-party-docs` and `how-arbitrum-works/priority-gas-auction`. `scripts/sidebar.test.ts` fails
when any other `index.mdx` under `content/docs/` has a `<Cards>` block or has no `<SectionCards>`.
The list of the five is `CURATED_LANDING_PAGES` in that file.

## Page metadata

`generateMetadata` in the docs page emits:

- the title and description from frontmatter;
- `alternates.canonical`, the absolute page URL;
- Open Graph: `type: article`, `siteName` from `appName` in `lib/shared.ts`, `url` equal to the
  canonical, the page image from the `og/` route, and `modifiedTime` when a date is known;
- a `summary_large_image` Twitter card with `site: @arbitrum`.

`og:type` is `article` for every docs article, the section landing pages included. The site root
publishes its own title, description and card from `app/(home)/page.tsx`, built on `siteTitle` and
`siteDescription` in `lib/shared.ts`. There is one HTML homepage and no separate `/docs` index.
The root's card is
`app/(home)/opengraph-image.tsx`, Next's file convention. Both cards come from `renderOgImage` in
`lib/og.tsx`, so they cannot drift.

The shared card uses the homepage hero's FK Screamer heading and Aeonik body face. Its background
is a 1200×630 capture of the actual hero gradient, color-dodge scan texture and navy slashes:
Satori cannot render the blend itself. After changing the hero background, start the dev server
and run `node scripts/generate-og-background.ts` (set `DOCS_BASE_URL` if it is not on port 3000).
Commit the resulting `public/img/og-hero-background.jpg`. The OG renderer reads that image and
the local fonts directly, without an HTTP request. `public/fonts/aeonik-regular.otf` is an
uncompressed copy of the site's WOFF2 face, since Satori does not support WOFF2.

**Do not add a `title.template` to `app/layout.tsx`.** Keep page titles as written in frontmatter,
without an automatic suffix.

### The site URL rule

Every absolute URL in metadata, the sitemap and robots.txt comes from `getSiteUrl()` in
`lib/shared.ts`. The rule itself is `resolveSiteUrl` in `lib/site-url.ts`:

- `NEXT_PUBLIC_SITE_URL` when set, and it must parse as an absolute URL or the call throws;
- otherwise `http://localhost:3000`;
- **except in a production build** (`VERCEL_ENV` or `NEXT_PUBLIC_VERCEL_ENV` is `production`),
  where a missing value throws.

`NEXT_PUBLIC_*` is inlined at build time, so without the throw a misconfigured production build
would ship every canonical pointing at localhost. `next.config.ts` imports the same module and calls
it first, which makes it the check that always fires. `app/layout.tsx` also calls it at module scope
for `metadataBase`. `lib/shared.ts` imports nothing heavier than that module, so the sitemap and
robots routes can use it without pulling in `lib/source`. `scripts/lib/site-url.test.ts` covers the
rule.

`RequestUpdateLink` is the one exception. It reads `NEXT_PUBLIC_SITE_URL` directly and falls back
to the site-relative path, because its URL goes into a GitHub issue a human reads.

### `/sitemap.xml` and `/robots.txt`

Both are Next metadata routes. `app/sitemap.ts` emits one entry per page from `source.getPages()`,
plus `/`, with `<lastmod>` when a date is known. Partials and the glossary are outside the docs
collection, so there is nothing to exclude. `app/robots.ts` allows everything and adds
`Content-Signal: search=yes, ai-input=yes, ai-train=no` through a rule's `other` field.

## Partials

Reusable `_`-prefixed fragments live in `content/partials/`, outside the docs collection, so they
can never be routed. They carry no frontmatter that matters: `<include>` strips it.

A page includes one with the root-anchored form, which survives the page moving:

```mdx
<include cwd>content/partials/_hardware-requirements.mdx</include>
```

Inside a partial, write the include file-relative (`<include>../_x.mdx</include>`), so the
fragment resolves from its own location. `_reference-chain-parameters.mdx` includes the generated
`_reference-gas-target-partial.mdx` this way.

The include is spliced in at build time, so its headings join the page's table of contents and
`check-links` validates its `#anchors` per including page. Root-absolute links (`/section/page`) written
inside a partial or a glossary entry are checked against the page index too, and reported against
the partial's own file and line; a relative link inside a partial is not, so write partial links
root-absolute. A missing include is reported as a finding with the including page and the line of
the `<include>`, and the other findings for that page still print. Writers find partials by
browsing `content/partials/`; there is no catalog.

Four partials are generated and carry a do-not-edit comment: `content/partials/precompile-tables/`
(`pnpm precompiles:generate`), `_reference-arbitrum-contract-addresses-partial.mdx` and
`_reference-canonical-factory-contracts-partial.mdx` (`pnpm contracts:generate`, from the
`@arbitrum/sdk` network registry, the snapshot `scripts/data/contract-addresses.json` that
`pnpm contracts:fetch` writes, and `scripts/data/contract-addresses.data.ts`) and
`_reference-gas-target-partial.mdx`
(`pnpm gas-target:generate`, from the snapshot `scripts/data/gas-target.json` that
`pnpm gas-target:fetch` reads from the `ArbGasInfo` precompile). Edit the generator or its data,
never the output. Every address is EIP-55 checksummed, because `<AEL>` throws on a bad checksum.

## Global variables

Values that move on a release cadence live in `content/vars.json`. `content/vars.ts` re-exports
the JSON with a `VarKey` type, so adding a key needs no code change. `<Var name="…" />` renders a
value inline. A few keys are read by code, not MDX, and nothing complains about them.

`pnpm lint` (rule `docs/unknown-var`) fails when a `<Var name>` or `{var:name}` in `content/` names
no key, because MDX is not type-checked and a missing key renders the string `undefined`.

**`<Var>` does not evaluate inside a fenced block or an inline code span.** The reader sees the
literal tag. Rule `docs/var-in-code` fails on it. When a command must be copy-pasteable,
hardcode the value in the code and put `<Var>` in the prose beside it. For `latestNitroNodeImage`,
`pnpm nitro:check-release --to <tag>` keeps those copies current, but only in files that carry the
marker `{/* sync-with-var: latestNitroNodeImage */}`. Never add the marker to a page that states a
Nitro version historically, such as an ArbOS release page, or a bump rewrites history.

### A variable in a link destination is a placeholder

A CommonMark link destination may not contain a space, so `[text](…<Var name="x" />…)` never
parses as a link. Write `{var:name}` in the destination instead:

```mdx
[Interface](https://github.com/OffchainLabs/{var:nitroRepositorySlug}/blob/{var:nitroVersionTag}/precompiles/ArbSys.go)
```

`remarkVarLinks` in `lib/var-links.ts` expands placeholders in link and image URLs, link titles,
definitions, and JSX `href`, `to` and `src` attributes. `check-links` expands them before it
resolves an internal `/<slug>` link. Two limits:

- A placeholder in prose fails the build, because MDX reads the braces as an expression.
- A local image path is imported before the plugin runs, so write it in full.

Rule `docs/var-in-link` fails on a `<Var>` in a destination or URL attribute, and on a placeholder
whose name is not an identifier. The plugin rereads `vars.json` on each compile and registers it
as a dependency of the page, so `pnpm dev` hot-reloads a placeholder after an edit.

### This repository's own URL has one owner

`docsRepositoryUrl` and `docsRepositoryBranch` in `content/vars.json` are this repo's GitHub
identity. `gitConfig` in `lib/shared.ts` reads them for the edit link and the "Request an update"
link, and the contribute partials write their links home as
`{var:docsRepositoryUrl}/blob/{var:docsRepositoryBranch}/…`. `lib/shared.ts` imports the JSON with
`with { type: 'json' }` because tests import it under `node --test`.
`scripts/lib/contribute-repo-links.test.ts` asserts that the links in
`_contribute-docs-partial.mdx` and in the PR template match `gitConfig`, and that no `.mdx` file
writes a docs-repository URL in full. `_know-more-tools-box-partial.mdx` also uses the placeholders
and is covered only by that last check.
`.github/pull_request_template.md` stays hardcoded because GitHub renders it, not this site.

The canonical documentation branch is `master`, including after the Fumadocs migration.
Keep `docsRepositoryBranch` and the PR template's file links aimed at `master`; development
branches do not change this value.

### Announcement banner

The bar above the navbar is Fumadocs' `Banner`, rendered in `app/layout.tsx` before `{children}`.
Five `vars.json` keys drive it: `announcementEnabled`, `announcementText`, `announcementLinkText`,
`announcementLinkHref` and `announcementId`. Three constraints:

- `vars:check` requires `announcementLinkHref` to be an `https` URL or a root-absolute path to a
  real page or `public/` file (`scripts/lib/announcement-link.ts`). `check-links` reads MDX only.
- `vars:check` requires `announcementId` to start with a letter and hold only letters, digits, `-`
  and `_`, since it becomes an element id and a selector. It is also the dismissal key in
  `localStorage`, so **a new message needs a new id**.
- The bar's height is fixed (`3rem`, `4rem` below 640px) because it feeds the layout's sticky
  offsets. No gate couples it to the text; the budget is in README.

### When Nitro moves a directory

Paths into the Nitro repository live as `nitroPathTo*` keys in `content/vars.json`. The prefix is
what registers them: `nitro:check-release` verifies each one, plus every content link under
`github.com/OffchainLabs/<nitroRepositorySlug>/blob/<nitroVersionTag>/`, against the GitHub
contents API at the target tag before it writes anything (`scripts/lib/nitro-upstream-paths.ts`).
It also verifies the code paths of every flow in `FLOWS` (`scripts/lib/nitro-flow-paths.ts`, which
reads `components/widgets/FlowDiagram/flows.ts`, which re-exports `FLOWS` from the generated
`flows.generated.ts`): `nitro`
paths at the target tag, `nitro-contracts` paths at the `nitroContractsCommit` resolved for that
tag.
The NodeInterface pins for `nitro-contracts` stay in `scripts/generate-precompile-tables.ts`
because they point at a fixed commit.

When a release moves a directory:

1. `pnpm nitro:check-release --to <tag>`, locally or in `nitro-bump.yml`, fails naming the pin or
   link that no longer resolves at the new tag.
2. Find the new path in the Nitro release diff.
3. Edit the pin in `content/vars.json`, or the link when a file moved but its directory did not.
4. Rerun `pnpm nitro:check-release --to <tag>` when the move came with a release bump, or plain
   `pnpm nitro:check-release` when it did not, then `pnpm precompiles:generate` and
   `pnpm cli:generate`.
5. Open the PR by hand and run the gates locally, since the automated branch gets no CI run.

`check-links` skips external URLs, so this check is the only thing that sees these links, and it
runs only here, not in CI, because the gates stay offline.

## Glossary and inline references

`content/glossary/*.mdx` is a reference collection (`{ id, title, sortAs? }`, body is the
definition). `lib/references.ts` is the registry; the collection is dynamic, so an entry's body
comes from `await entry.load()` and `Term` and `ReferenceList` are async server components. `<Term id="…">text</Term>` renders the text with
the definition in a popover (`components/HoverPopover`, a non-modal dialog that opens on hover,
focus or click, so the links inside a definition are reachable by keyboard), rendered on the server
so each page ships only the definitions it cites. `<ReferenceList collection="glossary" />` renders the whole
collection on the glossary page.

`pnpm lint` (rule `docs/unknown-term`) fails on an unknown id or an unknown
`<Reference collection>`; `pnpm references:check` fails on a duplicate id or an entry with no `id`
frontmatter. A `<Term>` inside a partial is allowed: the include is
spliced into the page at build time, so the server component renders in the page like any other.
Rule R3 now only forbids ESM-importing (`import X from '…/_x.mdx'`) a partial that holds one,
because an imported partial can end up in a client module where a server component is illegal; no
component imports a partial today. (R3 used to forbid the tag in every partial, which cost thirteen
hovers on the run-a-node and launch-chain pages.) A new term is a
new file in `content/glossary/`. A new reference type is a new collection in `source.config.ts`
plus one registry entry.

## Custom MDX components

`components/mdx.tsx` is the registry and the source of truth. It spreads Fumadocs' defaults (which
include `Callout`, `Card`, `Cards` and code blocks) and adds:

- Fumadocs' `Accordions`, `Tab`, `Tabs`, `Step`, `Steps` and `ImageZoom`. Markdown images render
  through `ImageZoom` too.
- `Accordion` from `components/mdx/Accordion.tsx`, Fumadocs' own with the panel force-mounted.
  Fumadocs unmounts a closed accordion panel and an inactive tab, so their text never reaches the
  server HTML that search engines index. The registry force-mounts both (using the local
  `FindableTab.tsx` wrapper for tabs). `use-findable-panel.ts` sets `hidden="until-found"` after
  hydration and synchronously activates the panel on the browser's `beforematch` event. Search
  reveals skip the accordion animation so the browser can immediately highlight and scroll to
  the match. Let the browser apply `content-visibility` through `hidden="until-found"`; an explicit
  closed-state `content-visibility: hidden` can prevent Chromium from discovering the text when
  the hook adds the attribute. Browser tests exercise native text search and text-fragment reveal.
- `Callout` is wrapped too: it gets `role="note"` and, when it has no title, a visually hidden
  label naming its type, so the type is not conveyed by colour alone.
- `AEL`, an address explorer link (`components/mdx/AddressExplorerLink.tsx`).
- `Term`, `ReferenceList` and `Var` from `components/mdx/`.
- `SectionCards` from `components/mdx/SectionCards.tsx`, the card grid of a section landing page,
  generated from the sidebar. See [Section landing pages](#section-landing-pages). It is a server
  component. It needs the URL of the page it is on, so `getMDXComponents` takes that URL as its
  second argument and `app/(docs)/[...slug]/page.tsx` passes `page.url`.
- Three widgets under `components/widgets/`, each used by one page and each behind a `next/dynamic`
  boundary in its `index.tsx`: `EdgeChallengeFlow` (BoLD,
  client only), `VendingMachine` (the cupcake demo, which pulls in viem) and the node
  troubleshooting set (`TroubleshootingChecklist`, `ChecklistItem`, `ConfigGuidance`,
  `TroubleshootingConfig`, `TroubleshootingReport`).

Callouts are `<Callout type="info|warn|error|idea|success" title="…">`. Fumadocs also accepts
`warning` as a spelling of `warn`; write `warn`. A Docusaurus `:::` line renders as text, and
`pnpm lint` fails on one.

The registry also overrides `a`: an internal link ending in `.pdf` renders as a plain anchor so
Next's `<Link>` does not prefetch the file. Every other link goes through Fumadocs' relative-link
resolver.

An internal link that `source.getPageByHref` resolves is wrapped in `components/LinkPreview`, a
hover card in the style of Wikipedia's page previews. The card opens on mouse hover after 400 ms
and closes on leave or Esc. It is one anchor that opens the previewed page, with its `#hash`, in a
new tab. Touch and `(hover: none)` devices get no card. A link that wraps a `<Term>` keeps the Term
popover and gets no card, and a link inside a glossary definition gets none either (the component
checks for the `data-hover-popover` and `data-hover-popover-panel` attributes that
`components/HoverPopover` sets). The two cards share a panel but differ on purpose: the Term card
has a left accent and a "Glossary" kicker and is a reading surface; the preview card has a
"Preview" kicker with an arrow, its title in the link colour, and a hover tint, because the whole
card is a link. The card shows the page title, its frontmatter description and the lead, muted.
For a `#section` link it shows the section heading and its text, with the page title as a caption.

The data is the `structuredData` export, read through `await page.data.load()` because the
collection is dynamic, which `remarkStructureOptions` in `lib/mdx-options.ts` limits to headings
and paragraphs. `lib/preview-text.ts` runs before Fumadocs' `remarkStructure`
and hands it the plain text of each one: a paragraph through the `node.data.structuredData` hook, a
heading through `'search'`-namespaced `replaceSource` edits on its children, so a `<Var>` reads as
its value and markers and `<Term>` wrappers are gone. `lib/link-preview.ts` turns it into one JSON
per page: `description` (from frontmatter), `lead` (the text before the first heading) and
`sections` (the text under each heading id), the last two clipped to 350 characters.
`app/preview/[...slug]/route.ts` prerenders it at `/preview/<slug>/preview.json`; any other path
404s. The component fetches the JSON on the first hover and caches the promise in memory for the
session. A 404 or a failed fetch caches as no card. A page that opens with a heading has no
lead text, so its card shows the title and description only. Tables and code never contribute
text, so an excerpt can end on a colon.

### Image captions

Fumadocs' `ImageZoom` has no caption prop: its props are the image props plus `zoomInProps` and
`rmiz`. A caption is a sibling `<figcaption>` inside a `<figure>`, with the markdown image on its
own line between blank lines so MDX parses it as markdown rather than as JSX text:

```mdx
<figure>

![Nitro support windows](/img/nitro-support-policy.png)

<figcaption>Nitro support windows</figcaption>
</figure>
```

Nothing in the registry maps `figure` or `figcaption`; both pass through as HTML, and Fumadocs'
prose styles size and color the caption.

### Image sizing

`app/global.css` caps an image inside `.prose` at 600px wide (`max-width: min(100%, 600px)`),
which restores the common case the Docusaurus `img-600px` class covered on 55 of the 64 sized
images without editing a page. An image marked `data-wide` escapes the cap and takes the full
column. There is no per-image width and no `img-*px` utility: the presets were dropped in
`3a5cb1e0d` on the claim that no stylesheet defined them, which was wrong (master's `custom.css`
did), and the cap is the replacement rather than a restoration, so that a writer never has to pick
a number. CONTRIBUTE has the writer's version.

`EdgeChallengeFlow` renders a committed snapshot, `public/data/edge-challenge-flow.json`, refreshed
by hand with `pnpm edge-challenge:fetch` from Arbitrum Sepolia. It has no `--check` mode because a
live source is never stale, only older.

### Remote images are never fetched at build

`lib/mdx-options.ts` sets `remarkImageOptions: { external: false }`, so the build never requests a
third-party image. A local `/img/…` src is measured from `public/`, and a missing raster file fails
the build. A missing `.svg` is skipped silently by the remark image plugin, so check SVG paths by
eye. A markdown image with a remote src reaches Next's image component with no dimensions and
renders broken. Commit the file under `public/img/`, or wrap a plain `<img>`:

```mdx
<ImageZoom>
  <img src="https://…" alt="…" />
</ImageZoom>
```

Rule `docs/remote-image` blocks the markdown form.

## Diagram sources

Diagrams of Nitro parts and the messages between them live in `diagrams/` as text files. One source
feeds two outputs, so the interactive widget and the static SVG cannot drift apart. To make a new
diagram from a raster or a description with a coding assistant, follow
[diagrams/AUTHORING.md](diagrams/AUTHORING.md).

```text
diagrams/
  project.yaml              lanes, kinds, repos, finality, card and the SVG layout
  theme.yaml                the colours and font that the widget and the SVG share
  parts.yaml                every part, once
  flows/<flow-id>.md        one flow: YAML header, then one section per step
  assets/bg-frag.svg        background drawn under every static SVG
  assets/offchain-logo.svg  the logo on the map's Offchain group outlines
```

`pnpm diagrams:generate` (`scripts/generate-diagrams.ts`) writes two kinds of output:

- `components/widgets/FlowDiagram/flows.generated.ts`, the data the flow widget reads.
  `FLOWS` holds every flow that has steps, keyed by its `widget:` value or, without one, by its
  id. Each flow carries its resolved `map`: box centers, edge routes, label and badge positions.
  `PROJECT` holds the part of `project.yaml` the widget reads: every lane, the kinds with
  `widget:` colours, `finality`, the repos with a `code:` link, `card`, `groups` and the `map`
  texts. `THEME` holds `theme.yaml` unchanged. A page renders a flow with `<FlowDiagram flow="<key>" />`, from
  `components/widgets/FlowDiagram/index.tsx`.

The widget code holds no project content and no colour. Labels, per-lane and per-kind colours,
repos and card text come from `PROJECT`. The form values (gradient, connector, focus ring, chip,
badge, font, opacity) come from `THEME`. Another project reuses the widget with its own `diagrams/`
folder, and changes the look by changing `diagrams/theme.yaml`. `pnpm test` fails when a file in
`components/widgets/FlowDiagram/` other than `flows.generated.ts` holds a hex or `rgb(` colour.

The widget draws a flow as one fixed map, a plain SVG at the coordinates in the flow's `map:`
header. Every part is always drawn. The browser runs no layout, so the server renders the map, and
a reader without JavaScript sees the whole flow and its step list. The map opens on the whole flow
of the first path, with every step of the path lit. A step lights only its own parts and edges, and
the band of its lane. Each edge a path uses carries a badge with the numbers of every step that
uses it, such as `4, 5`. A step that lights no edge puts its badge on the top right corner of its
first part, so every step number shows on the map. A click on a badge opens its first step.

The key is a strip along the bottom of the map, in the map's column. Under it sits the step strip:
the counter, Whole flow, and the current step's text in full. The strip is a plain block: it never
covers the map or the key, and on a short screen the reader scrolls down to it.
Back and Next are two arrows in the map's frame, one against each side of the map (`StepArrow` in
`FlowDiagram.tsx`). They carry `data-step-back` and `data-step-next`, as the panel buttons do in
full screen, and only one pair renders at a time.
Then come the finality track and every step of the path as one line (its `summary`, in two columns
from a 720px widget). A part is a button. Clicking it, or Enter on it, opens a card over the map's
top corner away from the part, with `runs`, `card.body`, `card.facts` and a docs link that
`LinkPreview` previews on hover. Escape closes the card, then returns to the whole flow. ArrowLeft
and ArrowRight step while focus is inside the widget.

The map fills the width of its frame between the two arrows (`[data-map-svg]` in
`app/global.css`; the frame is a flex row). The map never draws narrower than 820px, so its text never draws below
about 10px. In a narrower widget the map scrolls sideways inside its frame, under the arrows, which
stick to the frame's edges, and the page does not scroll.
In a widget of 1080px or more on a screen under 920px tall, the strip is a 290px column beside the
map instead, and the map's floor is 720px. After each step change the widget scrolls the step's lit
parts into view: sideways in the frame, and up or down into the space under the site header.

A step also zooms the map to what it uses: its parts, the routes and labels of its edges, and its
badge, plus a 40-unit margin (`components/widgets/FlowDiagram/zoom.ts`). The zoom is a CSS
`transform` on one `<g data-map-zoom>` inside the SVG, so the SVG keeps its size and `viewBox`, and
the sizing above still holds. It goes to at most 1.8x, never past the map's edges, and moves over
500ms, or at once under `prefers-reduced-motion`. When the frame scrolls sideways, the step must fit
the part of the map the frame shows, so a phone page barely zooms and keeps its sideways scroll.
The whole flow, the server render and the detail dialog show the whole map. A button below full
screen turns the zoom off, for a reader who wants every part in view at every step; it starts on.

The button at the top of the controls column, on the map's right, turns full screen on and off, and
the button below it turns the zoom on and off. The
column is 44px wide and also holds Next, so the buttons never cover the map; in a widget too narrow
for the map's floor, the column sticks to the frame's right edge over the scrolling map. The top stays in
view where a short screen cuts off the bottom of the map. A part card that opens on
the right starts below the buttons, and picks its side from where the part is drawn, zoom included. Escape also leaves it,
after closing an open card, and the page returns to where it was. Full screen fixes the widget over
the page and fits the screen, so nothing scrolls but the map frame (sideways, on a phone) and the
panel's one scroll area. It keeps every part of the widget: the path tabs, a caption over the map
with the current step's number, `summary` and time, the map, and a panel. The panel has the
counter and Whole flow, then Back and Next as two equal buttons, then one scroll area: the step
text, an "All steps" heading, the finality track and the step list. A step change scrolls that area
back to the step text. The key stays along the bottom of the map. From a 900px widget the panel is
a column beside the map, 26% of the widget between 340px and 440px, and the map scales to fit what
is left. A landscape phone gets a 240px column and no caption, which repeats the panel. Narrower,
the panel sits under the map and key, and the map takes three fifths of the height with a 720px
floor.

A step hash is `#<path>-step-<n>`, or `#step-<n>` for a flow with one unnamed path. `#<path>-all`
opens the whole flow of a path. The whole flow of the first path has no hash.

A step with a `detail` flow shows a "Look inside" button in the step strip, which opens the detail
dialog. While that step is current, the map also draws a "Look inside" pill on the bottom edge of
the detail's part. The pill is for mouse and touch only, and it pulses until the reader opens a
detail once. While the dialog is open the step hash ends in `-detail`, and loading such a hash
opens the dialog.

From 1280px (`xl`), a page with a flow diagram shows no "On this page" column, and the diagram
takes that column's width. The page text keeps its width. `FlowDiagram` in `index.tsx` wraps the
widget in a server-rendered `<div data-flow-diagram>`, and one rule in `app/global.css` matches
it with `:has()`, so the first paint already has this layout and scrolling changes nothing. While
the AI chat panel is open in that column, the diagram is as wide as the page text. Below 1280px
nothing changes.

- `public/img/<svg>.svg` for every flow with `static:` and `svg:`, for example
  `public/img/haw-transaction-lifecycle.svg`.

Edit `diagrams/project.yaml`, `diagrams/theme.yaml`, `diagrams/parts.yaml` and
`diagrams/flows/*.md`. Never edit
`flows.generated.ts` or a generated SVG, because the next run overwrites them. `pnpm diagrams:check`
is a CI gate. It fails when either output differs from what the sources produce.

A part in `parts.yaml` takes `label`, `kind` and `lane`, and optional `tech`, `docs`, `runs`,
`card` and `optional`. `tech` is the sub-line on the box; for a contract, write its Solidity name.
`docs` is the path of a docs page, such as `/how-arbitrum-works/deep-dives/sequencer`, linked from
the part's card. `pnpm diagrams:generate` fails when `docs` is not the URL of a page under
`content/docs/`. `runs` says who runs the part. `card: { body, facts }` is what the part does, and
a list of short facts; both take `{var:name}` and inline code in backticks. `optional: true` draws
the box dashed, for a part the chain works without.

### A flow file

The file name without `.md` is the flow id. The YAML header takes these keys, and an unknown key
fails.

| Key         | Meaning                                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`     | Required. The diagram title.                                                                                                                                     |
| `parts`     | Required. Part ids from `parts.yaml`. `{ seq: { label: 'Sequencer', tech: 'Go' } }` overrides the label or tech for this flow only.                              |
| `edges`     | A mapping of edge id to `<source> -> <target> "label" [dashed\|dotted]`. `<->` draws a double-headed arrow and takes an optional second label, for the way back. |
| `widget`    | The key in `FLOWS`. Defaults to the flow id.                                                                                                                     |
| `showLanes` | `false` hides the lane bands. Defaults to `true`.                                                                                                                |
| `paths`     | A list of `id`, `label` and `steps`, the ordered paths the widget offers. Each step id must be a step of the flow, once per path.                                |
| `card`      | Overrides the `card` from `project.yaml`. Needs all six keys: `overviewTab`, `failureTab`, `symptoms`, `impact`, `recovery` (strings) and `showFlag` (boolean).  |
| `static`    | A mapping of part id to `[column, row]`, the part's grid cell in the static SVG. Needs `svg`, and every part needs a cell.                                       |
| `svg`       | The output file name, lowercase with dashes, without `.svg`. Needs `alt` and `static`.                                                                           |
| `alt`       | The alt text, written to the SVG `<desc>`.                                                                                                                       |
| `scene`     | A picture of chips that move between the parts, one stage per step. In the detail dialog it replaces the map. See below.                                         |
| `map`       | The fixed positions the widget draws. Required for a widget flow; a detail flow needs `map` or `scene`. See below.                                               |

`tech: ~` drops the sublabel of a part in that flow. Every part and every edge end must be in the
flow's `parts` list.

Both ends of every edge a step uses must be parts of that path's steps. `pnpm test` fails
otherwise.

`map` takes these keys, in map units. A unit is one pixel when the map is drawn at its full width.

- `size: [width, height]`, the canvas.
- `box: [width, height]` overrides `map.box` from `project.yaml` for this flow.
- `bands` maps a lane id to `[x, y, width, height]`. Only a lane with `widget:` colours can have a
  band. The first two bands get a dashed line midway between them, labelled with
  `map.boundary` from `project.yaml`.
- `parts` maps every part id of the flow to the `[x, y]` center of its box.
- `edges` maps an edge id to how it runs; an edge left out runs between the facing sides of its two
  boxes. `from` and `to` pick a side, `n`, `e`, `s` or `w`, or `[side, offset]` along it. `points`
  gives the whole route instead: the first point on the source box border, the last on the target
  box border. `label` and `anchor` place the label, `back` and `backAnchor` the second label of a
  `<->` edge, and `mark` the step badge. On a `<->` edge each label starts with an arrow (↓, ↑, →
  or ←) for the way it runs, from the route's start and end points; screen readers skip it, and the
  chip widths count it. By default the label sits above the longest horizontal
  segment, or right of the longest vertical one, and the badge sits halfway along the route.
- `groups` lists `{ group, parts, label?, at? }`. It draws a dashed outline 8 units around the
  parts, labelled with the group's `short` from `project.yaml`, or `label`. When the group has a
  `logo`, the chip shows the logo instead of `short`, after `label` when there is one (such as
  `incl.`). `at` moves the label.

`pnpm diagrams:generate` checks the map and fails with the flow file when a part has no position,
lies outside the canvas or outside its lane's band, or sits less than 12 units from another box;
when a title or sub-line is wider than its box; when an edge segment is neither horizontal nor
vertical, a route does not start and end on its boxes' borders, an edge runs through a box, or two
edges cross or overlap; when a label is off the canvas, on a box, on another label or on an edge;
and when, on any path, a step badge sits on a label, a box other than its own, or another badge.
The widget draws with the same text sizes (`components/widgets/FlowDiagram/mapMetrics.ts`), so a
map that passes draws without collisions.

`scene` takes four keys, and an unknown key fails. `diagrams/flows/pga-round.md` has one.

- `legend` is one line of visible text that says what the text on a chip means.
- `boost` is the badge text under a boosted chip. Keep it to one short word.
- `chips` maps a chip id to the text on the chip.
- `stages` maps a step id to `alt`, `places` and an optional `boosted`. `alt` is one sentence that
  describes the picture at that step, for a screen reader. `places` maps a part id to the chip ids
  it holds, in slot order. `boosted` lists the chip ids that show the badge.

The loader fails when a stage key is not a step id, a step has no stage, a `places` key is not in
the flow's `parts`, a chip id is not in `chips`, a stage leaves out a chip or places it twice, or a
`boosted` id is not in `chips`. The dialog draws one container per part, stacked in `parts` order,
with the part's `label` and `tech`. It highlights the parts of the current step. A chip moves when
its place changes between two steps, or changes at once when the reader asks for reduced motion.
A detail flow without `scene` draws its `map` in the dialog, where a part is not a button and
opens no card. A flow with a `map` cannot use `dotted` edges: the generator fails on one, and only
the static SVG draws them.

A step is a `## Title {#id}` section. A step id must be unique in the file and use lowercase letters
and digits joined by single dashes. The first paragraph can
be metadata, one `key: value` pair per line or several joined with `·`. The other paragraphs are
the step text, which is required. Lists, code blocks and other headings do not parse.

| Key        | Meaning                                                                                                                                                                                                                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`     | Required. A lane id from `project.yaml`.                                                                                                                                                                                                                                                           |
| `parts`    | Part ids the step uses, comma separated, from the flow's `parts`.                                                                                                                                                                                                                                  |
| `edges`    | Edge ids the step uses, comma separated, from the flow's `edges`.                                                                                                                                                                                                                                  |
| `flag`     | A flag name the step shows.                                                                                                                                                                                                                                                                        |
| `code`     | The main code path, `<repo>/<path>[:<line>]`. The repo is a key under `repos` in `project.yaml`.                                                                                                                                                                                                   |
| `cites`    | More code references, separated by `,` or `;`. See below.                                                                                                                                                                                                                                          |
| `finality` | A finality id from `finality` in `project.yaml`.                                                                                                                                                                                                                                                   |
| `docs`     | A link to a docs page, `[label](href)`.                                                                                                                                                                                                                                                            |
| `summary`  | One sentence for the step list. Required in a widget flow. Plain text: no quotes around it.                                                                                                                                                                                                        |
| `time`     | A short duration chip, such as `About 12 to 15 minutes` or `{var:arbOneDisputeWindowDays} days`. Plain text: no quotes around it.                                                                                                                                                                  |
| `detail`   | `<part> -> <flow-id>` links the step to another flow from that part. A detail cycle fails. An optional `-> <step-id>` names the step that Next on the detail flow's last step goes to; without it, Next goes to the next step. That step must come after this one on every path that has this one. |

A `cites` entry takes one of three forms. A full `<repo>/<path>[:<line>]` stands alone. A bare
`<file>[:<line>]` resolves against the directory of the step's `code:` path, so the step needs a
`code:` entry. A bare number reuses the file of the previous entry.

A `### Failure` heading ends the step text. It holds exactly three paragraphs that start with
`**Symptoms.**`, `**Impact.**` and `**Recovery.**`.

`diagrams/flows/transaction-lifecycle.md` is a complete widget example, and
`diagrams/flows/tx-lifecycle-overview.md` is a complete static SVG example.

### Project config

`diagrams/project.yaml` holds what every flow shares.

- `lanes` maps a lane id to a `label`. A lane with `svg: { fill, stroke, label }` also draws a
  band behind its parts in the SVG. A lane with `widget: { accent, fill, border }` can be a band
  on a map, named by `label`; `fill` and `border` are `[inactive, active]` pairs. `short` is
  optional and no output reads it.
- `kinds` maps a part kind to a `label` and to `svg` colours: `fill`, `title`, `sub`, and optional
  `stroke`. The optional `svg.key` replaces `label` in the SVG key. `widget: { fill, title, sub,
shape }` holds the widget colours, and puts the kind in the widget key. `shape` is `rounded`
  (the default), `pill` or `double`, an inner border for contracts. A precompile has its own
  `precompile` kind, a white `rounded` box: it answers at a fixed address like a contract, but it
  is built into ArbOS, not deployed, so it is not drawn as one. With
  `widget.offLane: { lane, label }`, the widget key reads `offLane.label` when a part of that kind
  in the flow is not on `offLane.lane`.
- `repos` maps a repo name to its GitHub `url`. `code` is the base of a widget code link, such as
  `https://github.com/OffchainLabs/{var:nitroRepositorySlug}/blob/{var:nitroVersionTag}`. The
  widget fills each `{var:name}` from `content/vars.json`, then appends `/<path>` and `#L<line>`.
- `finality` maps a finality id to a `label` and an optional glossary `term` id. The step card
  badge links to `/glossary#<term>`.
- `card` holds the default step card labels, with the six keys of a flow's `card`.
- `groups` maps a group id to `label`, the legend text, and `short`, the label on the map, for a
  set of parts one operator runs. The optional `logo` is a one-colour SVG under `diagrams/`, such as
  `assets/offchain-logo.svg`. The loader keeps its `viewBox` size and each path's `d`, and fails on
  any element other than `<svg>` and `<path>`. The map draws the logo 14 units tall in the theme
  ink.
- `map` holds `box`, the default box size, `boundary`, the label on the line between the two chain
  bands, and `optional`, the legend text for optional parts. Required.
- `svg` sets the static layout. Loading the project needs `canvas`, the `cols` and `rows`
  coordinates of the grid, the `box` size, `scale` and `offset`. The optional `reserve` is an area no
  box may overlap. Rendering an SVG also needs `background`, a fragment file under `diagrams/`.

`diagrams/theme.yaml` holds the colours and font that the widget and the static SVG share, one
key per role. A comment above each key names what it colours. Every key is required, and a
missing or unknown key fails `pnpm diagrams:generate` with the file, line and key. The SVG reads
`ink`, `chip` and `font`; the widget reads every key. A Tailwind class cannot read a runtime
value, so each widget canvas sets `focus` as the `--flow-focus` CSS variable, and the focus ring
classes read `focus-visible:outline-(--flow-focus)`.

The widget accepts a smaller set than the loader. `scripts/generate-diagrams.ts` checks every widget
flow against `project.yaml`. It rejects a part whose kind has no `widget:` colours, a step lane
without `widget:` band colours, a finality id that `finality` does not declare, a repo without
`code`, a widget flow without `map`, a detail flow without `map` or `scene`, and a widget flow step
without `summary`. It also fails when `project.yaml` has no `card` or no `map`. Dashed, dotted and
double-headed edges draw as written.

### Limits of the static renderer

`renderSvg` in `scripts/diagrams/render-svg.ts` throws an error that names the flow file when:

- a part has no `static` pin, or the pin is outside `svg.cols` or `svg.rows`.
- two parts share one grid cell.
- a part sits in the top-right cell (last column, row 0), which holds the key, or overlaps
  `svg.reserve`.
- a lane band would start above the canvas, so a banded lane cannot sit in row 0.
- an edge starts and ends on one part, or a straight edge passes through another box.
- text is too wide. The renderer estimates 0.52 em per character. A title line must fit the box
  width minus 32. A sublabel must fit the box width. An edge label must fit the edge.

Parts sit on grid cells only. The renderer has no free placement.

## Page weight and what loads late

`components/mdx.tsx` is a server module that every docs page imports, so Next cannot split what it
references. Every client component it reaches statically lands in every docs page, and any plain
`.css` file one of them imports becomes a render-blocking stylesheet on all of them. That is why
each widget sits behind `next/dynamic`, and why shared component styles live in `app/global.css`
or as Tailwind utilities.

`LinkPreview` is a small client module that every docs page carries. It reuses `@floating-ui/react`,
which `HoverPopover` already ships. The preview JSON loads on hover only and is cached, so page
weight does not grow with the number of links.

A docs page loads three stylesheets. Check after any component change:

```bash
curl -s http://localhost:3000/stylus | grep -o '<link rel="stylesheet"' | wc -l
```

Use `grep -o … | wc -l`, not `grep -c`: every stylesheet link sits on the document's first line.
`scripts/static-docs-http.test.ts` asserts the same count against the built site, so a fourth
stylesheet fails the build job.

Other things not to undo:

- **The search dialog mounts on first open.** `app/layout.tsx` passes `preload: false` to
  Fumadocs' search options, so `components/inkeep/inkeep-search.tsx` loads the Inkeep bundle only
  when the dialog opens. Fumadocs defaults to `preload: true`, which would fetch the bundle on
  every page load. When `NEXT_PUBLIC_INKEEP_API_KEY` is unset, search is disabled; this site has no
  `/api/search` fallback route.
- **The AI chat panel** mounts in `components/ai/layout.tsx`, which `app/(docs)/layout.tsx` loads
  through `next/dynamic` only when `NEXT_PUBLIC_AI_CHAT_ENABLED` is `true`. With the flag unset the
  layout and bundle have no chat panel code. The panel posts to `app/api/chat/route.ts`, which
  returns 503 without `INKEEP_API_KEY`. Add a Vercel WAF rate-limit rule on `POST /api/chat` before
  setting `INKEEP_API_KEY`: the route is live whenever the key is set, with or without the flag.
  `lib/ai/chat-request.ts` checks each request before it reaches Inkeep: origin, `Content-Type`,
  body size, message count and the text length of each user message. The origin check stops
  browsers only. The panel sends the last 10 messages. The search dialog's "Ask AI" closes the
  dialog and opens the panel with the query through `lib/ai/bridge.ts`. With the panel mounted, the
  dialog hides cxkit's "Ask AI" card and remounts cxkit after the hand-off, so the next open shows
  search. The layout holds only the open state, the `Ctrl + /` and `Escape` keys, the "Ask AI"
  controls and the queue for a search query (`components/ai/chat/open.tsx`). It loads the chat
  (`AIChatLazyPanel` in `components/ai/search.tsx`, with AI SDK and the markdown renderer) through
  `next/dynamic` on the first open, so a page load downloads none of it. A query from search waits
  in the queue until the chat loads and sends it once. The files under `components/ai/chat/` are
  vendored from `@fumadocs/cli@1.7.3`; update them by running that CLI again. Local edits to
  re-apply after an update: `open.tsx` is not vendored, and `index.tsx` imports `useAIChat` from
  it and no longer has the open state, the keyboard listener, `useAIChat` or `AIChatTrigger`.
- **Fonts are self-hosted** under `public/fonts/` and loaded with `next/font/local` in
  `app/layout.tsx`. Never add `next/font/google`: it makes the build fetch from Google. Only the two
  upright Aeonik faces preload. The italic is its own declaration so it can skip preloading, and
  the `em, i, …` rule in `app/global.css` points italic elements at it. JetBrains Mono (fenced
  code) is the latin subset with its licence beside it, and keeps a variable `100 800` weight so
  bold tokens stay bold.
- **`lucide-react` stays on the version `fumadocs-ui` resolves** (`pnpm why lucide-react`), or two
  copies ship.
- **The home hero image** sets `preload`, `fetchPriority="high"` and `loading="eager"` together on
  purpose.

`@inkeep/cxkit-primitives` would request the Inter face from Google Fonts at runtime once its chunk
loads, sending every visitor's IP to Google. The Inkeep config sets
`theme: { disableLoadingDefaultFont: true }`, so it does not; the widget renders in the site's own
font. The report-only Content Security Policy (see [Response headers](#response-headers)) carries
no Google Fonts entry, so if the option is ever dropped the request shows up as a CSP report.

## Theme

`app/global.css` is the whole theme: it imports Tailwind, Fumadocs' `neutral.css` and
`preset.css`, then sets the tokens in a `@theme` block. There is no other stylesheet on a plain docs
page apart from the two Fumadocs ships, and PostCSS is configured in `package.json` (a
`postcss.config.ts` is ignored silently and Tailwind stops compiling).

- **Two token families.** `--color-arbitrum-*` (navy, blue, cyan, stone, gray, dark-gray, grey) is
  the raw arbitrum.io palette and is the same in both themes; never remap one in `.dark`.
  `--color-fd-*` is the Fumadocs theme built on it, and every `fd` token set in `@theme` is set
  again in `.dark`. Components use `fd` tokens, not palette tokens, so a colour change lands in
  both themes. `--ifm-*` is Docusaurus and does not exist here.
- **The sidebar override.** Fumadocs' `neutral.css` sets `--color-fd-muted`,
  `--color-fd-secondary` and `--color-fd-muted-foreground` on `.dark #nd-sidebar`, which outranks
  `.dark`. `global.css` carries a `.dark #nd-sidebar` block that maps those three back to the brand
  values; without it the dark sidebar is Fumadocs grey and a `.dark` edit never reaches it.
- **Breakpoints.** Components use Tailwind's `sm`, `md`, `lg`, `xl` and their `max-*` forms, and
  so does `global.css` (`max-md:` for the prose type scale, `max-xl:` for the navbar). The one
  custom variant is `nav-sm` (`max-width: 1104px`), the width at which the navbar links stop
  fitting on one line; Tailwind has no step there.
- **Utilities.** `bg-repeating-lines` draws the hairlines on the home and 404 pages; `hex-clip` is
  the hexagon bullet the navbar links carry. `small-table` is not a utility but a class the `.prose`
  block styles (`<table className="small-table">`), for dense tables such as the node
  troubleshooting page.
- **Tokens beyond colour.** `--shadow-button-glow`, `--shadow-card-hover` and
  `--drop-shadow-hex-glow` are the three shadows; `--font-display` is FK Screamer for the home hero.
  The status pair `--color-fd-success` and `--color-fd-danger`, and the hues the BoLD widget uses,
  live in `@theme` too, so a widget never carries a colour literal.
- **Sidebar contrast.** In light mode the active sidebar item carries a 5% primary tint so its
  label clears 4.5:1; the dark side needs none.
- **Prose.** The `.prose` block applies the arbitrum.io type scale, list markers, blockquote,
  table and inline-code styles on top of Fumadocs' typography plugin. It is unlayered so it beats
  the plugin, and every selector is wrapped in `:where()` so its specificity stays at one class and
  a page can still override it. Image sizing is covered under [Image sizing](#image-sizing). A heading inside a `not-prose` island (the accordion trigger
  is an `h3`) drops the scale.
- **Focus.** A global `:focus-visible` rule draws the ring in `--color-fd-ring` (blue in light,
  cyan in dark, both over 3:1 on their background). Never remove an outline without a replacement.
- **The navbar selectors are structural.** `:is(#nd-subnav, #nd-nav) [data-header-body]` and the
  `> div:first-child`, `[data-search-full]` and `> div:last-child > div:first-child` rules under it
  restyle Fumadocs' notebook header by its DOM shape
  (`node_modules/fumadocs-ui/dist/layouts/notebook/slots/header.js`), and
  `components/home-header.tsx` reproduces that shape so the home page gets the same navbar. A
  `fumadocs-ui` release that changes the header DOM breaks the layout silently; `fumadocs-ui` is
  pinned to an exact version for that reason, and the navbar is the first thing to check after a
  bump, at 1280px, 1104px and phone width.

## Redirects

Every redirect lives in `redirects.config.ts`, consumed by `next.config.ts`. Next compiles them into
the routes manifest Vercel reads, so there is no `vercel.json`. Adding one would shadow this file,
because Vercel applies `vercel.json` routes first. Nothing generates the list at build time: it is
a hand-maintained array, and `move-doc` is the only tool that writes to it.

The file has two blocks:

- **Between the `AUTO-GENERATED` markers**, one entry per moved page, appended by
  `pnpm move-doc`. Never hand-edit between the markers.
- **After them**, hand-maintained entries for genuine legacy aliases, retired pages and assets.
  Unchanged paths serve directly, with no redirect merely to add a `/docs` prefix.

**Permanence.** An entry is `permanent: true` (308) when its source was a canonical page route on
`docs.arbitrum.io` (one of the page routes in `scripts/data/master-routes.json`), a file master
published at that URL, or a URL this site itself used to serve (every `move-doc` entry): that URL is
in search indexes and inbound links and will never serve a page again. `/welcome/get-started`
also keeps the 308 master gave it. Every other legacy entry is
`permanent: false` (307): those URLs were already redirects on master, and a temporary answer keeps
the mapping free to change. The header comment in `redirects.config.ts` states the rule; keep to it
when adding an entry.

**The `.md` twins.** `next.config.ts` derives a `.md` twin for each alias whose destination is a
documentation page (`lib/markdown-redirects.ts`): a second redirect from `<source>.md` to
`<destination>.md`. External destinations and public assets get no twin, nor do pattern sources and
sources that already end in `.md`. The root overview is served directly at `/index.md`. The twins
are derived in `redirects()`, never written to the file, and the redirect test checks the combined
list. Markdown requests still run the tracking proxy once before the rewrite.

**Route compaction.** After deriving the twins, `next.config.ts` calls
`lib/compact-redirects.ts` to group literal aliases with the same destination and permanence into
one exact regex alternative per group. This reduces the custom route count that Next scans on
each request, while preserving every HTML and markdown URL, fragment and status code. Pattern
routes stay in place, and groups are split before reaching Next's compiled regex length limit.
Keep editing the individual entries in `redirects.config.ts`; the grouping happens in memory.

`pnpm move-doc <from> <to>` rewrites every internal link that resolves to the page (keeping each
link's written form), moves the file with `git mv`, re-bases its relative links, updates
`meta.json`, and appends the redirect. `--dry-run` prints the changes. It touches no other redirect.
When an older entry pointed at the old URL, or a page moves back to a URL an earlier move
redirected away, `scripts/lib/redirects-config.test.ts` fails and names the entry to fix by hand.
That test asserts that every internal destination names a page under `content/docs`
(case-sensitively), a file under `public/` or a markdown mirror, that no source is a live page, that
nothing chains or loops, and that no source is listed twice; it runs over the hand-written list and
the derived `.md` twins together, and every pattern entry (today, the audit-report PDFs) needs a
dedicated test of its own. Never hand-write a `.md` entry: the twin is derived. The 18 legacy
`features/` sources point at the `chain-config/**` and `extend-the-protocol/**` pages that replaced
the retired decision pages; two point at the Arbitrum Foundation's AEP fee calculator, as master's
own redirects did.

`scripts/lib/master-routes.test.ts` covers the entries that are missing.
`scripts/data/master-routes.json` is a frozen list of the 294 page routes docs.arbitrum.io served
before the cutover, and the test fails when one of them is neither a page under `content/docs` nor
matched by a redirect source. Never regenerate the list from a later master; if master publishes a
page before the cutover, add its route by hand, as was done for
`/notices/glamsterdam-sepolia-notice`.

**Choosing a legacy destination**, in order:

1. A destination verified by hand, by comparing the old page's title with the candidates.
2. If the same path names a live page, no redirect is needed.
3. A whole-section rename, such as `/run-arbitrum-node` to `/run-a-node`.
4. The one local page with the same title.
5. The one local page with the same basename, when the basename was unique upstream too.
6. The nearest section landing, for a page that was never ported.

One entry falls under rule 6 and carries a comment: upstream's "Sequencer" page. Porting that page
means retargeting its entry by hand. **A redirect to a wrong page that exists is worse than a 404**,
and no test can see it, so decline rather than guess. Never add a source that names a live route:
Next's redirects run before routes.

Deleting a page is not a move. Write its redirect by hand in the same commit. A page that the
Docusaurus site served is in `scripts/data/master-routes.json`, and `pnpm test` fails until its URL
is a page or a redirect source again.

### Removed at the migration

URLs the Docusaurus site served that this site does not, with the reason, and the redirect where
one exists. The list comes from the September 2026 review's sweep of 1,609 master-era URLs.

- **Root `.md` mirrors** (`/<slug>.md`, about 300 URLs master told readers to fetch). Served
  directly: `next.config.ts` rewrites `/<slug>.md` and `/index.md` onto the mirror route, and derives
  a `.md` twin for every alias in `redirects.config.ts` whose destination is a page, so the "append
  `.md`" habit still works. Routing uses rewrites and redirects; the tracking proxy still runs once
  for the markdown request and records a PostHog event in production.
- **Audit-report PDFs** at `/assets/files/<name>-<hash>.pdf` (47 files). Redirected by one pattern
  entry to `/audit-reports/<name>.pdf` under `public/`.
- **`/category/best-practices`, `/category/troubleshooting`**, Docusaurus generated-index pages for
  the Stylus section, and **`/blog`**, an empty listing. Redirected.
- **`/img/haw-transaction-lifecycle.png`**. The diagram is an SVG now; redirected to it.
- **`/glossary.json`**. It fed the Docusaurus Quicklooks component. The glossary is rendered on the
  server here (`<Term>`, `<ReferenceList>`), so there is no derived file and no redirect. Nothing in
  this repo reads it; whether anything outside did is not known.
- **Six `/*-faqs.json` files** (`bridging`, `building`, `building-orbit`, `building-stylus`,
  `get-started`, `node-running`). They fed the FAQ structured-data component, which `a429f7004`
  removed with its gate. No redirect.
- **234 partial routes** such as `/arbitrum-essentials/bridging/partials/_token-compatibility`.
  Docusaurus routed every partial because master's `exclude` replaced the default underscore
  exclusion, and master itself classed them as non-canonical and kept them out of its sitemap and
  `llms.txt`. Partials live outside the docs collection here and cannot be routed. No redirect,
  except for the former Docusaurus modal pages under `/launch-arbitrum-chain/partials/` that still
  get inbound links. They are grouped under one comment in `redirects.config.ts`.
- **The three `.otf` and `.woff` fonts** under `/fonts/`. Renamed to the `.woff2` files in
  `public/fonts/`; no page links a font file.
- **`/.nojekyll`** (a GitHub Pages artefact) and **`/img/devdocs.png`** (only ever the
  `twitter:image` of the old site, pointing at `developer.arbitrum.io`). Not carried over.
- **`/img/haw-token-gateway.svg`**, a 6.5 MB raster wrapped in SVG that no page referenced. Not
  carried over.
- **The "Request an update" auto-close.** The old issue template promised that a non-docs issue
  would be closed with a templated reply; the `check-undocumented-issues.yml` workflow that did it
  was not carried over, and the template no longer says so.
- **`/llms.txt` changed shape.** It carries a title, a summary and one `.md` link per page, rather
  than master's list. Consumers that parsed the old shape need updating.

## Routing and `proxy.ts`

There is one locale and no `[lang]` segment. Pages live under `content/docs/` and serve at
`/<slug>`, preserving existing root-level article URLs. `app/(docs)/[...slug]/page.tsx` uses a
URL-neutral route group and a non-optional catch-all, leaving `/` to `app/(home)/page.tsx`.
`docsRoute` is an empty prefix for links; the loader uses `/` as its `baseUrl`. Avoid joining `/`
with a path that already starts with `/`, which would create a protocol-relative URL.

**Markdown mirrors.** `app/llms.mdx/docs/[[...slug]]/route.ts` serves every page as markdown at
`/llms.mdx/docs/<slug>/content.md`, as `text/markdown; charset=utf-8`. `next.config.ts` rewrites
`/<slug>.md` (and `/index.md`) onto it after checking static routes and public files.

**`Accept` negotiation.** A page URL, `/` included, serves its mirror when the `Accept` header
prefers `text/markdown` or `text/x-markdown` over HTML; `text/plain` and `*/*` get HTML. `proxy.ts`
decides with `isMarkdownPreferred` from `fumadocs-core/negotiation`, which compares q-values, and
rewrites to the page's `/<slug>.md` twin (`/index.md` for `/`, `lib/markdown-negotiation.ts`), which
the rewrites above take on to the mirror; Next runs `next.config.ts` rewrites after the proxy's. Its
matcher lets any
path in when `Accept` names markdown, so a browser's page request never runs the proxy. The proxy
rewrites only a page URL: `next.config.ts` inlines every page URL from `buildIndex` as `DOCS_PAGE_PATHS`.
Any other path, such as an unknown slug or the home page's `/opengraph-image-<hash>`, keeps its own
response and is not tracked. Redirects run before the proxy, so an alias redirects first. In
`next dev`, a page added after startup is not negotiated until a restart. The mirror route sends
`Vary: Accept`; the HTML page cannot, because Next replaces `Vary` on an app page and a `Vary` set
in the proxy is dropped. So a shared cache past Vercel that stored the HTML can hand HTML to a
markdown request, and never the markdown to a browser.

`content/docs/index.mdx` provides
the root markdown overview; it is excluded from the sidebar and the article route's static
parameters. The sitemap lists `/` only once. `/og/docs` and `/llms.mdx/docs` remain machine
endpoints. `/llms.txt` lists every page with its title, summary and `.md` link, and
`/llms-full.txt` concatenates them; `lib/llms-index.ts` shapes the index (master's title and
summary, one `.md` link per page). The text the mirrors serve is the authored source, sliced by
Fumadocs' `remarkLLMs` (through `includeProcessedMarkdown` in `source.config.ts`) with the edits the
site's plugins record through `replaceSource`. `remarkLlmsMarkdown` in `lib/llms-markdown.ts`
records one for each component: `<Var>` becomes its value, `<Term>` and the other wrappers become
their children, `<Callout>` a blockquote opening with its title or type, `<Accordion>` and `<Tab>`
a level-4 heading and body, `<Cards>` a link list, `<AEL>` an explorer link, `<ImageZoom>` a
markdown image, and a self-closing widget nothing. `<SectionCards>` becomes a marker comment
followed by its hand-written cards as a link list. The plugin cannot see the sidebar, so
`getLLMText` in `lib/source.ts` replaces the marker with the generated cards, in the line format
of `<Cards>`. The mirror and the page show the same cards in the same order. `remarkVarLinks` records the expanded link
destination and `remarkStripMdxComments` the removed comment, because a plugin that only mutates
or removes a node leaves the mirror as authored. Code is never touched, an unknown `<Var>` keeps
its tag so the typo stays visible, and the rendered page is unaffected because the edits live
beside the tree. The HTTP smoke suite asserts that no component tag or `{var:}` placeholder reaches
`/llms-full.txt` or a mirror outside code.

`/preview/<slug>/preview.json` is a third machine endpoint. It is static, `proxy.ts` does not track
it, and `lib/http-headers.ts` gives it no CORS header.

### Response headers

`headers()` in `next.config.ts` is the one place response headers are set, and `poweredByHeader`
is off.

- Every route: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera, microphone and geolocation off; `clipboard-write` stays at its
  default because the Copy Markdown button needs it), `X-Frame-Options: DENY`, and a
  `Content-Security-Policy-Report-Only`. The rules live in `lib/http-headers.ts`, which imports
  nothing so the tests can read it. The CSP is report-only
  because pages are prerendered, so a nonce is impossible and `script-src` and `style-src` need
  `'unsafe-inline'`; before enforcing it, add a report endpoint and watch a week of reports. HSTS
  is left to Vercel, which already sends it on the custom domain.
- `/`: a `Link` header advertising `/llms.txt` (`rel="service-doc"`) and the sitemap, as the
  Docusaurus site did.
- `/llms.txt`, `/llms-full.txt` and the markdown routes: `Access-Control-Allow-Origin: *`, so a
  browser-side agent can fetch them, as it could from the Docusaurus site.

The mirror route also sets `Access-Control-Allow-Origin: *` and `Vary: Accept` itself: `headers()`
matches the request path, and a page path negotiated to markdown is not on the list above.

**`/.well-known/`** holds the MCP discovery card, `public/.well-known/mcp/server-card.json`. It
advertises the Inkeep MCP server over these docs, the same service behind search. Nothing
regenerates it; the HTTP smoke suite checks that it is served.

### Request tracking

`proxy.ts` records a PostHog `llms_file_fetched` event for `/llms.txt`, `/llms-full.txt`,
`/<slug>.md`, `/index.md`, the `/llms.mdx/` mirror, and a page URL negotiated to markdown. Its
`config.matcher` selects markdown and LLM requests; HTML navigation does not run the proxy.

- **Production only**: it checks `VERCEL_ENV === 'production'`, so nothing fires locally or on a
  preview, and no key is needed to run the app.
- **Every markdown shape counts as `/<slug>.md`** (or `/index.md` for the root), so one page is one
  series. The matcher sees
  the request before the rewrite, and a rewrite does not re-enter the proxy, so each request counts
  once.
- **Each event gets a random `distinct_id`** and `$process_person_profile: false`. The series
  counts fetches and bot categories, not readers. No IP address is read, and `user-agent` and
  `referer` are truncated to 512 characters before they are forwarded, since a client controls
  both.
- **`$current_url` uses `getSiteUrl()`**, so the `*.vercel.app` alias does not split a page into two
  series.
- **The capture goes through `event.waitUntil()`** on the `NextFetchEvent`, so the response is
  never delayed. Do not swap in `waitUntil` from `@vercel/functions`, which reads a request context
  Next 16 does not set and drops the promise silently. A non-OK PostHog response is logged, since
  `fetch` resolves on HTTP errors.

Classification lives in `lib/llms-tracking.ts`, which imports only `lib/shared.ts`, and the
`Accept` negotiation in `lib/markdown-negotiation.ts`, which imports nothing, so
`scripts/lib/llms-tracking.test.ts` and `scripts/lib/markdown-negotiation.test.ts` test the real
modules.

## Static routing at the site root

`app/(docs)/[...slug]/page.tsx` exports `generateStaticParams()` over the nonempty slugs from
`source.generateParams()` and `dynamicParams = false`. Every article is prerendered at build,
and any other slug gets
the prerendered 404 page from `app/not-found.tsx` with status 404, without rendering the docs page.
The `og/` and `llms.mdx/` routes prerender one entry per page as well, and both export
`dynamicParams = false`, so an unknown slug answers 404 without rendering and without writing an
entry to the ISR cache. The OG route also answers 404 unless the last segment is `image.png`.
Without those two lines any junk URL under either route rendered (a fresh Satori PNG on the OG
route) and was cached for a year, 404s included.

Docs pages serve a `Cache-Control` header carrying an `s-maxage` directive; the value is Next's
own, and the smoke suite asserts the directive, not the number. The 404 keeps Next's `no-store`
directives.

Two consequences to accept:

- A page added without a rebuild answers 404. A failed build keeps new pages offline while existing
  pages keep serving the last good build.
- Anything that makes the route dynamic, such as reading `searchParams` in the page, breaks the 404. Next would then render `notFound()` mid-stream and replace the body with an empty error shell
  that still returns 404. Enabling Cache Components removes `dynamicParams` and has the same effect.

To check the 404 by hand:

```bash
pnpm build && pnpm start
curl -sS -D - -o body.html http://localhost:3000/does-not-exist
```

Strip `<script>` blocks before grepping the body: a 200 page also carries the 404 copy in its
flight payload. `scripts/static-docs-http.test.ts` asserts this against a running build.

## Analytics

Five paths send events to one PostHog project. They share only the project token and the ingest
host. A sixth integration, HubSpot tracking, reports to the Offchain HubSpot portal.

| Path                                   | Where                                                   | Runs                                 |
| -------------------------------------- | ------------------------------------------------------- | ------------------------------------ |
| Page feedback (`docs_feedback`)        | `lib/posthog.ts`, a server action                       | everywhere                           |
| Web analytics (`$pageview`)            | `lib/posthog-consent.ts`, client                        | production, under consent            |
| Inkeep search (`inkeep_*`)             | `lib/inkeep.ts`, through `captureConsentedPosthogEvent` | production, consent only             |
| AI chat panel (`inkeep_*`)             | `lib/ai/events.ts`, through the same helper             | production, consent only             |
| 404 reports (`404_error`)              | `components/analytics/not-found-tracker.tsx`            | production, stripped without consent |
| Markdown fetches (`llms_file_fetched`) | `proxy.ts`, server                                      | production only                      |
| HubSpot tracking                       | `lib/hubspot.ts`, client                                | production, consent only             |

The two server paths carry no visitor identifier and are outside the consent banner. Everything in
the browser goes through CookieYes.

### CookieYes

`components/analytics/cookie-consent.tsx` loads the CookieYes banner after hydration (`next/script`
`afterInteractive`). Loading it earlier lets CookieYes insert its banner before hydration finishes,
and React's recovery can then remove the banner while CookieYes considers itself initialized,
leaving the visitor unable to choose. The website key is `NEXT_PUBLIC_COOKIEYES_ID`, scoped per
Vercel environment: the production key for Production, the staging key for Preview and Development.
Without a key there is no banner, HubSpot never loads, and PostHog counts every visit cookieless
after its timeout.

CookieYes shows one of two banners by visitor location and reports which as `activeLaw`: `gdpr` (opt
in: the EU/EEA, the UK and the other regions in its geo rules) or `ccpa` (opt out: everywhere else,
and its fallback when geolocation fails). Regions are configured in the CookieYes dashboard.
`lib/analytics-consent.ts` reads the `analytics` category by law. The opt-in banner needs an
explicit acceptance. The opt-out banner counts as accepted until the visitor opts out. A missing
or unknown law is read like the opt-in banner: only an explicit acceptance of the category counts,
and missing CookieYes counts as no consent. CookieYes fires its update event for the opt-out banner's defaults too, and the
payload carries neither the law nor whether the visitor acted, so the reader reads saved consent
back from `getCkyConsent()` on every update.

`app/global.css` restores the banner's paragraph margins (Tailwind's preflight zeroes them) and
repaints it in dark mode from the `--color-fd-*` tokens.

### PostHog

`lib/posthog-consent.ts`, connected by `components/analytics/posthog-analytics.tsx`, is the same
consent integration Offchain runs on its other sites. Keep a change to the consent rules in
step with them. It starts only when
`NEXT_PUBLIC_VERCEL_ENV` is `production` and `NEXT_PUBLIC_POSTHOG_KEY` is set.

- PostHog runs with `cookieless_mode: 'on_reject'`. Without analytics consent it counts the visit
  cookieless and stores nothing. Consent switches to cookie-backed analytics. Withdrawal removes the
  cookie, the SDK's window id and its opt-out flag, and returns to cookieless.
- Without consent only `$pageview`, `$pageleave` and `404_error` leave; `before_send` drops every
  other event, whatever the project's remote config turns on. Those events lose the device, locale,
  viewport and scroll-depth properties, the ad click ids (`gclid`, `fbclid` and the rest, also inside
  the URL properties), `ph_keyword`, and every referrer path: `$referrer` and the 404 report's
  `referrer` are reduced to their origin. The 404 report also drops `userAgent`. `$ip` and
  `$raw_user_agent` stay for PostHog's server-side cookieless hash.
- Autocapture runs only with consent. Session replay, heatmaps and dead clicks stay off for
  everyone. Surveys, product tours and conversations stay off because they load remote scripts
  configured outside code review. Feature flags never load: the site reads none, and the `/flags`
  request skips `before_send` and sends the timezone. `advanced_disable_flags` is set straight
  after `init`, not in it, because in `init` it would also turn off remote config.
- PostHog waits up to 3 seconds (`COOKIEYES_LAW_TIMEOUT_MS`) for CookieYes to report its law, so
  opt-out banner visitors start on cookies with their landing attribution. If CookieYes never
  reports, it starts cookieless. A visitor who navigates during the wait still gets a landing
  pageview with the original URL and its `utm_*` parameters (not the ad click ids).
- Client-side navigations are captured by the SDK (`capture_pageview: { path: true, search: true }`). The
  SDK's `'history_change'` shorthand tracks the path only and would miss a query-only navigation.
- `defaults` stays pinned (`'2026-08-30'`) so an SDK upgrade cannot change what is captured. From
  `'2026-05-30'` the SDK debounces persistence writes by 250ms; the tests flush that before reading
  storage.

`inkeep_*` events go through `captureConsentedPosthogEvent`. Events raised before CookieYes reports
wait in memory (at most 100, with their original time and page). Once CookieYes reports a law
without consent, the queue is emptied and later events are dropped, so a later acceptance sends
nothing from the refused period. Inkeep's `search_query` is text the visitor typed, which is why
these events need consent. `lib/ai/events.ts` never sends message text: `inkeep_user_message_submitted`,
`inkeep_assistant_message_received` and `inkeep_assistant_source_item_clicked` set `component_type`
to `ChatButton` or `SearchBar`, and a source click adds `source_link`.

Autocapture must not read visitor input either. The chat panel's message list
(`components/ai/chat/conversation.tsx`) carries `ph-no-capture`. The Inkeep modal renders inside an
open shadow root, where PostHog follows a click through `composedPath()` but its `ph-no-capture`
check stops at the shadow root. `lib/posthog-consent.ts` therefore marks DOM events whose path
passes through an `inkeep-shadow*` host (a capture listener on `window`, which runs before PostHog's
on `document`) and drops the autocapture events they produce in `before_send`. The listener is
attached only while analytics consent turns autocapture on, and skips `pointermove` and
`pointerup`, which PostHog only uses to track a press and never captures from. A pointer pressed
inside the modal and released just outside it fires a click on `<body>`, which PostHog attributes
back to the pressed element; the exclusion carries over from the Inkeep pointer-down to that click.

The 404 page reports `404_error` through `captureNotFoundEvent`, which waits for PostHog to start
and sends with or without consent (stripped as above without it). Those events show inbound URLs
the redirect map misses.

The PostHog project needs cookieless server hash mode turned on; without it, cookieless events are
dropped.

### HubSpot

`lib/hubspot.ts`, connected by `components/analytics/hubspot-tracking.tsx`, inserts the HubSpot
loader (`js.hs-scripts.com/50627473.js?businessUnitId=4314583`, the Offchain portal and the
Arbitrum business unit, as arbitrum.io loads it) only once CookieYes reports analytics consent,
and only in production. It is never a static tag or a React `<Script>`: React can hoist an async
script ahead of CookieYes. Withdrawal pushes `doNotTrack` and `setHubSpotConsent`; HubSpot's own
banner is disabled and only analytics is ever granted. The script stays in the page after
withdrawal, since removing it would not unload code that already ran. HubSpot's automatic pageview
covers the first view; client-side navigations are sent with `setPath` and `trackPageView`.
Accepting again after a withdrawal, once HubSpot has loaded, counts the current page once. CookieYes must list `hubspotutk`, `__hstc`, `__hssc`
and `__hssrc` under Analytics so it deletes them on opt-out.

### Tests

`lib/analytics-consent.test.ts`, `lib/hubspot.test.ts`, `lib/posthog-consent.test.ts` (mocked SDK)
and `lib/posthog-consent.sdk.test.ts` (the real SDK in jsdom) run on vitest, the second half of
`pnpm test`. They are the only vitest suites; `vitest.config.ts` pins the PostHog env to dummy
values, and `vitest.setup.ts` fails any test that reaches `*.posthog.com`. The real-SDK suite runs
on `https://docs.arbitrum.io/`: on `localhost` the SDK marks the visitor as a test user during init,
which no production visit does.

`NEXT_PUBLIC_POSTHOG_KEY` is the publishable, write-only `phc_` token. Page feedback posts
server-side, so it works locally with the key set.

## Scripts are TypeScript, run by Node

Every script, test, data table and root config is TypeScript that Node runs
directly (`node scripts/x.ts`). There is no tsx, ts-node, `.mjs` or `.js`. The one exception is the
analytics consent suites in `lib/*.test.ts`, which vitest runs (see [Analytics](#tests)).

- `package.json` has `"type": "module"`.
- `tsconfig.json` sets `erasableSyntaxOnly` (no enums, namespaces or parameter properties),
  `verbatimModuleSyntax` (a type-only import says `import type`) and `allowImportingTsExtensions`.
- A relative import in any file Node runs carries its `.ts` extension.
- `tsconfig.json` includes `**/*.ts`, so `types:check` type-checks every script.
- PostCSS is configured in the `postcss` key of `package.json`. Next ignores a `postcss.config.ts`
  silently, and Tailwind would stop compiling.

Node 26 is stated in two places that must agree: `engines.node` and the `node-version` key in each
workflow that sets up Node (`ci.yml`, `upstream-refresh.yml`, `nitro-bump.yml`, `faq-refresh.yml`
and `gas-target-refresh.yml`). Vercel reads `engines.node`, which overrides the project's Node.js
Version setting. pnpm only warns when Node is outside the range, so CI and Vercel are what hold
the version.
Never bypass `engines`.

Dependencies in `package.json` take caret ranges; `pnpm-lock.yaml` decides what installs, and CI
installs with `--frozen-lockfile`. `fumadocs-ui` and `fumadocs-core` stay exact, because the navbar
CSS depends on Fumadocs' header DOM (see [Theme](#theme)).

## The gates

`.github/workflows/ci.yml` runs on pushes and PRs to `main`, `master` and `fumadocs`, in two jobs.

**`Gates`**, in order:

| Step               | What it proves                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `audit`            | No advisory in `pnpm-lock.yaml` beyond those listed under `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`                                                                                                                                                                                                                                           |
| `types:check`      | `.source/` regenerates, generated Next types, and `tsc` over the project. Not the frontmatter                                                                                                                                                                                                                                                          |
| `test`             | Every `scripts/**/*.test.ts` and `eslint/**/*.test.ts` suite: the content rules on their fixtures, the sidebar and redirect tests, the frozen master-route fixture (`scripts/data/master-routes.json`), no `'use client'` module reaching `lib/source`, no `next/font/google` import; then vitest over the analytics consent suites in `lib/*.test.ts` |
| `vars:check`       | The announcement banner keys in `content/vars.json` are valid                                                                                                                                                                                                                                                                                          |
| `references:check` | Every glossary entry has an `id`, ids are unique, and no partial holding a `<Term>` is ESM-imported                                                                                                                                                                                                                                                    |
| `contracts:check`  | The two contract-address partials match `@arbitrum/sdk`, the snapshot and the data file                                                                                                                                                                                                                                                                |
| `gas-target:check` | The gas-target partial matches its `scripts/data/gas-target.json` snapshot; offline, CI never calls an RPC                                                                                                                                                                                                                                             |
| `diagrams:check`   | `flows.generated.ts` and the generated SVGs match the sources in `diagrams/`; offline                                                                                                                                                                                                                                                                  |
| `faq:check`        | The six FAQ partials match their `content/faq/*.json` snapshots                                                                                                                                                                                                                                                                                        |
| `check-links`      | Internal links and their `#fragments` resolve in pages, partials and glossary entries, using the real MDX transforms; a missing include is a finding with a line                                                                                                                                                                                       |
| `lint`             | ESLint over `content/`: MDX that compiles but renders wrong, every `<Var>` and `<Term>` resolving, every page under `content/docs` satisfying the page schema in `lib/page-schema.ts` (below)                                                                                                                                                          |
| `format:check`     | Prettier                                                                                                                                                                                                                                                                                                                                               |

`audit` asks the npm registry, so an advisory published today fails every PR, including one that
touched no dependency. First bump the direct dependency that brings the package in. If a parent
still pins a vulnerable version, add an `overrides` entry in `pnpm-workspace.yaml` and name that
parent in its comment. If no patched release exists, add the GHSA id to `auditConfig.ignoreGhsas`
with the reason. Drop an override once `pnpm why <package>` shows every parent allows the fix.

**`Build and HTTP smoke tests`** runs `pnpm build` (which runs `format:check` and `check-links`
first), starts the server, and runs `scripts/static-docs-http.test.ts`. That suite checks what only
a built site shows: prerendered pages, markdown URLs, the 404 shape, mirrors free of MDX comments
and of `<Var>`, `<Term>` and `<Callout>` tags, the stylesheet count on a plain docs page, the MCP
card, home and docs metadata, and the contribute guide's links home. The build also catches a page
that compiles but throws at prerender. Nothing in the build reaches the network after
`pnpm install`.

The same job installs Chromium and runs `pnpm test:browser` against the server at `localhost`.
`tests/browser/findable-panels.test.ts` checks that native text search discovers inactive tab
and closed accordion content, then uses text fragments to trigger trusted `beforematch` events
and verifies that the matched content becomes visible. It also simulates repeated `beforematch`
events and checks manual tab and accordion controls. It exercises the built components and
styles, without automating the browser's native Find UI. See [Commands](README.md#commands) for local setup.

`merge-controlled.yml` fails a PR while it carries the `merge-controlled` label. Which checks block
a merge is decided by branch rules on GitHub, not by these files: until an admin makes it a
required status check, a red run is advisory. `sbom-export.yaml` generates a CycloneDX SBOM with
`cdxgen` from `pnpm-lock.yaml` on pushes to `master` and weekly, and uploads it to the
organisation's Dependency-Track; it gates nothing, it skips itself when the Dependency-Track
secrets are absent, and it is the Docusaurus repo's workflow restored for pnpm.

There is no pre-commit hook. Run the gates yourself before you push.

### The content rules

`pnpm lint` is ESLint 10 with one local plugin, `docs` (`eslint/plugin.ts`), configured in
`eslint.config.ts` for every `.mdx` and `.md` file under `content/`. There is no parser package in
between: `eslint/language.ts` is an ESLint language plugin, built the way `@eslint/markdown` builds
its own, that parses a file with the MDX, GFM, math and frontmatter micromark extensions, the same
tree `@mdx-js/mdx` gives the build. A rule is a file under `eslint/rules/` that visits mdast node
types; `eslint/shared.ts` gives the text rules the source with every fence, inline code span and MDX
comment blanked, so an example inside code is never reported, and gives the component rules every
JSX element with its paragraph and heading context, real JSX inside `{expressions}` included. The
one rule that looks inside code is `var-in-code`. A file that does not parse is one fatal finding
with its line. The editor's ESLint integration reports the same findings while you type. There is
no inline disable comment for these rules: fix the finding.

Per-file rules live here. What needs the whole repository stays a script: `check-links` (link
targets and compiled anchors), `references:check` (ids present and unique, no imported partial with
a term), `vars:check` (the banner keys in JSON) and the sidebar test. ESLint lints one file at a
time, and the anchor check compiles every page.

| Rule                           | Catches                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontmatter-schema`           | A page under `content/docs` whose frontmatter breaks `lib/page-schema.ts`; one finding per field                                              |
| `unknown-var`                  | A `<Var name>` or `{var:name}` that names no key in `content/vars.json`, a `<Var>` split across lines included; a `<Var>` with no static name |
| `unknown-term`                 | A `<Term id>` with no glossary entry, or a `<Reference>` to an unregistered collection                                                        |
| `docusaurus-directive`         | A `:::note` line, which renders as literal colons                                                                                             |
| `docusaurus-var-token`         | A Docusaurus `@@name@@` or `@@name=value@@` token outside code, which renders as the literal token                                            |
| `quicklook-anchor`             | A Docusaurus `<a data-quicklook-from="…">` anchor, which renders with no `href` and no hover; write `<Term>`                                  |
| `esm-in-page`                  | A top-level `import` or `export`; pages compile on demand, where Fumadocs supports neither (a `@site/` or `@theme/` alias gets a hint)        |
| `unknown-component`            | A capitalised JSX tag that is neither in `components/mdx.tsx` nor a Fumadocs default, which throws at render                                  |
| `callout-type`                 | A `<Callout type>` outside `info`, `warn`, `error`, `idea`, `success`                                                                         |
| `markdown-in-title`            | Markdown (`**`, backticks, a link) in a `<Callout title>`, where JSX attributes print it literally                                            |
| `block-component-in-paragraph` | A one-line `<Callout>` glued to the paragraph after it, which renders `<div>` inside `<p>` and breaks hydration                               |
| `tabs-null-default`            | `defaultValue={null}` on `<Tabs>`, which selects no tab so every panel is hidden on load                                                      |
| `var-in-code`                  | `<Var>` inside a fence or inline code, which renders as a literal tag                                                                         |
| `var-in-link`                  | `<Var>` in a link destination or URL attribute, or a malformed `{var:…}` placeholder                                                          |
| `link-in-heading`              | A link or bare URL in a heading, which nests `<a>` in `<a>` and breaks hydration                                                              |
| `tr-in-table`                  | `<tr>` directly in `<table>`, where the browser inserts a `<tbody>` and hydration breaks                                                      |
| `remote-image`                 | A markdown image with a remote src, which renders broken                                                                                      |

`scripts/lib/strip-code.ts` is the "ignore code" scanner for the scripts that read MDX as text
(`check-links`, `move-doc`); the ESLint rules take the same regions from the parsed tree.

### Hand-run tools

Only `faq:check`, `gas-target:check` and `diagrams:check` are also CI gates. Four workflows run some of them (below):

| Command                                 | Does                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm move-doc <from> <to>`             | Moves a page, see [Redirects](#redirects)                                                                                                                                                                                                                                                                                                                                                                                            |
| `pnpm nitro:check-release [--to <tag>]` | Reports a newer Nitro release and a stale go-ethereum or nitro-contracts submodule pin, verifies every `nitroPathTo*` pin, Nitro source link and code path of the Nitro flow widget at the pinned tag (contracts paths at the contracts commit), writes nothing; `--to <tag>` is the only writer: it bumps the pinned release, the node image and the marked image tags to that tag, or repairs the submodule pins at the pinned tag |
| `pnpm precompiles:generate` / `:check`  | Precompile tables from the pinned Nitro refs (fetches from GitHub); upstream doc comments, signatures and event names are escaped, never interpolated as MDX                                                                                                                                                                                                                                                                         |
| `pnpm contracts:fetch`                  | The snapshot `scripts/data/contract-addresses.json`: rollup, core proxy admin and fraud-proof contracts from the parent chains (public RPCs), factory addresses from the Chain SDK repository (no credentials)                                                                                                                                                                                                                       |
| `pnpm contracts:generate`               | The two contract-address partials from `@arbitrum/sdk`, the snapshot and the data file; offline                                                                                                                                                                                                                                                                                                                                      |
| `pnpm cli:generate` / `:check`          | The Nitro CLI flags page from the pinned tag's Go source                                                                                                                                                                                                                                                                                                                                                                             |
| `pnpm stylus:generate` / `:check`       | The Stylus by Example pages from `offchainlabs/stylus-by-example` at the commit pinned as `repoRef` in `scripts/data/stylus-examples.data.ts` (fetches from GitHub, or reads `--source-path`)                                                                                                                                                                                                                                        |
| `pnpm edge-challenge:fetch`             | The BoLD challenge snapshot from Arbitrum Sepolia                                                                                                                                                                                                                                                                                                                                                                                    |
| `pnpm faq:fetch`                        | The FAQ snapshots in `content/faq/` from the Notion "FAQ CMS" database (needs `NOTION_TOKEN`)                                                                                                                                                                                                                                                                                                                                        |
| `pnpm faq:generate` / `:check`          | The six `_troubleshooting-*-partial.mdx` partials from the snapshots; offline                                                                                                                                                                                                                                                                                                                                                        |
| `pnpm gas-target:fetch`                 | The gas-target snapshot `scripts/data/gas-target.json` from the `ArbGasInfo` precompile on Arbitrum One, Nova and Sepolia (three public RPCs, no credentials)                                                                                                                                                                                                                                                                        |
| `pnpm diagrams:generate` / `:check`     | `flows.generated.ts` and the static SVGs from `diagrams/`, see [Diagram sources](#diagram-sources); offline                                                                                                                                                                                                                                                                                                                          |
| `pnpm gas-target:generate` / `:check`   | The `_reference-gas-target-partial.mdx` partial from the snapshot; offline                                                                                                                                                                                                                                                                                                                                                           |

`upstream-refresh.yml` runs `nitro:check-release` and `precompiles:generate` every Monday at 08:00
UTC. It never writes `content/vars.json`. It opens `automated/upstream-refresh` as a maintenance
PR when the tables changed, and one "Nitro vX.Y.Z is available" issue per newer release, with the
bump checklist. A stale submodule pin is only reported in the job log; a human repairs it with
`pnpm nitro:check-release --to <pinned tag>`. `nitro-bump.yml` is a `workflow_dispatch` that takes
the agreed version, runs `nitro:check-release --to <tag>` plus both generators, and opens
`automated/nitro-bump` as a PR. A PR opened with `GITHUB_TOKEN` triggers no CI run, so review
either PR's diff and run the gates locally.

`faq-refresh.yml` runs `faq:fetch` and `faq:generate` every Monday at 08:00 UTC with the
`NOTION_TOKEN` repository secret, and opens `automated/faq-refresh` as a PR when a snapshot or a
partial changed. It is the only place the token is used; `faq:check` in CI is offline.

`gas-target-refresh.yml` runs `gas-target:fetch` and `gas-target:generate` every Monday at
08:00 UTC against the three public RPCs, and opens `automated/gas-target-refresh` as a PR when the
snapshot or the partial changed. It is the only place an RPC is called; `gas-target:check` in CI
is offline.

`contract-addresses-refresh.yml` runs `contracts:fetch` and `contracts:generate` every Monday at
08:00 UTC, and opens `automated/contract-addresses-refresh` as a PR when the snapshot or a partial
changed. The fetch reads the rollup from the Bridge, the core proxy admin from the Bridge's
EIP-1967 admin slot, and the fraud-proof contracts from the rollup, on each parent chain. It reads
the canonical factory addresses from the latest version file under `src/contracts/` in
`OffchainLabs/arbitrum-chain-sdk`, because no contract points to them. `contracts:check` in CI is
offline.

### Generated pages

- **`content/docs/run-a-node/nitro/cli-flags-reference.mdx`** is written by `pnpm cli:generate`
  from the Nitro source at `nitroVersionTag`, including its go-ethereum submodule. Only the region
  between `{/* GENERATED:START */}` and `{/* GENERATED:END */}` is replaced, so frontmatter and
  surrounding prose survive. Flags whose default is not a static value are declared in
  `scripts/data/nitro-cli-reference.data.ts`; anything else the reader cannot evaluate fails the
  run, as does a default holding a backslash before a pipe, which has no safe spelling in a table
  code cell. The fix for either is a hand-declared default in `defaultOverrides` in that file.
  Flag names must use dotted alphanumeric, hyphen or underscore segments. The generated region
  must pass `assertInertMdx` before formatting and before writing, so upstream names cannot become
  expressions in headings or JSX attributes. The Nitro ref must be a release tag.
- **`content/docs/stylus/stylus-by-example/`** is republished whole, frontmatter included, by
  `pnpm stylus:generate`. Each page carries a do-not-edit comment, so fix those pages upstream. The
  published set is the allowlist in `scripts/data/stylus-examples.data.ts`, whose order is the
  sidebar order and follows upstream's teaching sequence. The parent `meta.json` is hand-owned.
  Upstream is fetched at the commit pinned as `repoRef` in that data file, bumped by a reviewed
  one-line diff. Upstream's `metadata` export is parsed, never evaluated. The rest of each page is
  published as MDX, which the build runs, so after building each page the generator parses it with
  `@mdx-js/mdx` (`assertInertMdx` in `scripts/lib/generated-partial.ts`) and refuses a body holding
  any `import`, `export`, `{…}` expression or JSX element other than its own `<include>`, naming
  the page and line; comment-only `{/* */}` expressions pass, and a symlinked upstream file is
  refused. Without that check an upstream `export` would run at build with the Vercel environment
  and in every reader's browser. A relative link to a slug this site does not publish stops the
  run. `stylus:check` fetches upstream by default; `--source-path` uses a local clone containing
  the pinned commit. It is not a CI gate.
- **The precompile tables** escape upstream Solidity and Go text (signatures, doc comments, event
  names) before it lands in JSX, and each generated partial must pass the same `assertInertMdx`:
  no executable expression, and no element other than the table elements.
- **`content/docs/run-a-node/nitro/cli-flags-reference.mdx`'s code cells** escape `|` and refuse a
  `\|` in a flag default with a named error, since that sequence would end the code span and put
  upstream text into live MDX.
- **`content/partials/_troubleshooting-{users,nodes,building,bridging,arbitrum-chain,stylus}-partial.mdx`**
  are written by `pnpm faq:generate` from `content/faq/<key>.json`, which `pnpm faq:fetch` reads
  from the Notion "FAQ CMS" database: rows that are `Publishable` and `4 - Continuously
publishing`, routed by `Target document slugs` and ordered by `FAQ order index`. The mapping is
  `lib/faq-pages.ts`. Edit a question in Notion, never in the partial; `faq:check` fails on a hand
  edit. Answers carry literal values, no `<Var>`, and no `<Term>`. A block the renderer does not
  support, a Notion link, an unsupported link protocol, or a link to no page fails the fetch and
  names the Notion page. Inline-code delimiters are longer than embedded backtick runs, and link
  destinations encode Markdown and MDX delimiters. A table code value containing a backslash
  directly before a pipe is rejected during the fetch, including when Notion splits the value
  across adjacent code items: GFM cannot preserve that sequence in a table code span. Put that
  example outside the table. Before formatting and again before writing
  or checking a partial, `assertInertMdx` rejects executable MDX and permits only the renderer's
  `<Callout type="info">` elements with that single literal attribute. Rejected content leaves
  the destination partial untouched; fix the answer in Notion or put the example in code. The same
  snapshots feed the `FAQPage` JSON-LD that `lib/faq.ts` emits on those six pages.
- **`components/widgets/FlowDiagram/flows.generated.ts`** and the SVGs under `public/img/` named by
  a flow's `svg:` key are written by `pnpm diagrams:generate` from `diagrams/`. Edit the sources,
  see [Diagram sources](#diagram-sources). `diagrams:check` fails on a hand edit.

Generated `meta.json` files are not formatted: `.prettierignore` excludes `content/**/meta.json`,
and the generators write them with `format: false`.

## What nothing catches

- **Rendering.** `types:check` checks TypeScript; `pnpm lint` validates page metadata and MDX shape.
  Neither proves the render. Open changed pages on
  `http://localhost:3000`, not `127.0.0.1`, where React does not hydrate.
- **Runtime anchors.** `check-links` validates compiled heading ids but runs no components. Click
  changed anchors and confirm the target is visible under the sticky header.
- **A redirect to the wrong page that exists.**
- **A page added since the cutover and deleted without a redirect.** `master-routes.test.ts`
  knows only the routes master published; for a newer page, every gate passes while its URL starts
  to 404.
- **A remote image that has rotted.** Nothing requests third-party images.

Three gaps earlier versions of this list named are now tests: a `'use client'` module reaching
`lib/source` through its imports, a `next/font/google` import, and a fourth stylesheet on a docs
page (the HTTP smoke suite counts them).

## Contributor agent setups

Contributors can use Claude, Codex, or both. Shared agent files live under `.claude/`,
`.agents/`, and `.codex/`. Their paths can also be referenced by contributor-local
configuration that is outside this repository.

Keep existing skill, hook, asset, and environment files when updating agent guidance.
An obsolete path or a missing tracked consumer does not establish that a file is unused.
Retiring a file requires an explicit migration for the local setups that use it. Keeping
a Claude implementation does not replace a Codex hook invocation, or vice versa.

The duplicated writer and brand skill instructions should stay in sync across `.claude/skills/`
and `.agents/skills/`. The retained Codex hook configuration and scripts still contain legacy
paths; contributors must check those paths against their local integration. CI does not run
these agent hooks, and the repository does not establish which local agent loads them.

The retained hook commands invoke installed `node_modules/.bin` tools directly; missing tools fail
without fetching a package from the registry. The image-debt scanner keeps filenames separate from
validated numeric sizes. The brand SVG importer validates scene fields before producing XML, and
the contrast checker uses a private temporary directory. The PGA example uses a fresh directory
by default and rejects symlinked output files and directories before writing or removing frames.
