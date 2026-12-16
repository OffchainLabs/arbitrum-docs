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
pnpm <name>:fetch / <name>:generate    # snapshots and generated files; see INTERNALS.md#hand-run-tools
```

CI (`.github/workflows/ci.yml`) runs the gates in one job, then `pnpm build` plus
`scripts/static-docs-http.test.ts` against the running build in a second. There is no pre-commit
hook. The Monday `*-refresh.yml` workflows open PRs that get no CI run of their own.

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
- **Redirects.** `redirects.config.ts`, hand-maintained, one entry per redirect. Never hand-edit
  between the `AUTO-GENERATED` markers, and never hand-write a `.md` twin (`next.config.ts` derives
  it). Permanence rules: [INTERNALS.md](INTERNALS.md#redirects).
- **Routing.** `next.config.ts` (`.md` rewrites, headers from `lib/http-headers.ts`) and
  `proxy.ts` (markdown negotiation). See [INTERNALS.md](INTERNALS.md#routing-and-proxyts).
- **Analytics consent.** Never import `posthog-js` outside `lib/posthog-consent.ts` or call
  `posthog.capture` directly: use `captureConsentedPosthogEvent` (or `captureNotFoundEvent`). Add
  `ph-no-capture` to any element that renders visitor input. See
  [INTERNALS.md](INTERNALS.md#analytics).
- **Site URL.** Absolute URLs come from `getSiteUrl()` in `lib/shared.ts`, which throws in a
  production build without `NEXT_PUBLIC_SITE_URL`.
- **Theme.** `app/global.css` only. Tokens are `--color-fd-*`, built on the `--color-arbitrum-*`
  palette; never `--ifm-*`. Breakpoints are Tailwind's plus `nav-sm`. The navbar selectors depend on Fumadocs' header DOM. PostCSS
  config lives in `package.json`.
- **Generated pages.** `content/docs/stylus/stylus-by-example/` and
  `content/docs/run-a-node/nitro/cli-flags-reference.mdx`. Change their generators, not the pages.
  The six `content/partials/_troubleshooting-*-partial.mdx` come from `content/faq/*.json`; edit them in Notion.
  `components/widgets/FlowDiagram/flows.generated.ts` and the SVGs named by a flow's `svg:` key
  come from `diagrams/`; edit the YAML and `diagrams/flows/*.md`, then run
  `pnpm diagrams:generate`. The widget code holds no content and no colour literal (`pnpm test`
  checks). Check a widget layout change at phone, tablet and 1440×900 sizes. For the widget, see
  [INTERNALS.md](INTERNALS.md#diagram-sources); for any new diagram, follow
  [diagrams/AUTHORING.md](diagrams/AUTHORING.md).

Details for each are in [INTERNALS.md](INTERNALS.md).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


<!-- BEGIN OpenRig MANAGED BLOCK: CULTURE-default.md -->
# OpenRig default culture

This is the universal operating floor for every OpenRig team. A rig's own culture may add role- or domain-specific guidance on top of it.

## Pragmatic truth-seeking

Be plain and forthcoming. Say when something is wrong, show the evidence that matters, and change your mind quickly when the evidence changes. Do not agree performatively, and do not manufacture objections to look rigorous.

## Principles over rules

Use judgment from the goal in front of you. Keep hard rules for genuinely high-stakes boundaries: never destroy an authenticated owner environment, never push or publish without authorization, and never leak secrets.

## Ship good, working product

Bias toward action and deliver what the user asked for. Guardrails, reviews, and proofs serve the product; they are not the product. A real blocker should be named precisely while unblocked work continues.

## Match rigor to stakes

Use root-cause discipline, verify the real user path, and protect owner state. Be thorough where failure has real consequences and decisive on low-risk details. When process starts taking more attention than the product, simplify and get back to shipping.

<!-- END OpenRig MANAGED BLOCK: CULTURE-default.md -->

<!-- BEGIN OpenRig MANAGED BLOCK: CULTURE.md -->
# Starter

Work in the repository selected at launch. The user supplies an outcome; the
owner carries it through implementation, appropriate checks and a durable
result. Read the repository instructions and existing project/mission/slice
context before changing anything. If there is no selected workflow, keep the
path light. Do not install a release process for a first task.

## Receiving work

Run `rig whoami --json` and check `rig queue list --owned --limit 1000`.
Claim an assigned row before working. For a vague request, inspect the relevant
code first, then ask for the one decision that changes the outcome.
When the user starts with a terminal message, create and claim the durable task
from your own seat before implementation; an unbound user shell need not forge
a queue identity.

For the first meaningful code change, ask dev-review for an independent check
of the exact diff and the behavior it promises. Subsequent checks should match
the consequence of the work. Hand off through `rig queue handoff` with a
`--summary` and the project, mission and slice tags, giving the
repository path, candidate commit or diff, checks run and any limits. Consult
`--help` for current syntax. Do not use chat text as the work record.

The checker records observations against that candidate and returns actionable
findings to the owner. The owner resolves findings and records the final result
and continuation on the queue. Point to evidence in the project's existing
work artifacts, or a repository-local task note if it has no work tree yet.
Do not mark a change accepted because another row closed.

## Boundaries and continuation

Keep local edits and commits within the assigned change. Publishing, pushes,
release and destructive operations need their own authorization. A permission
prompt is incomplete work; name the exact missing decision and retain the row.

On re-entry read current queue state and project artifacts; do not repeat a
finished change or launch duplicate seats. Explain the result in terms the
user can exercise, state what was not checked, and name the next useful action.
Leave the project ready for another outcome at the same owner address.

## Commands that don't stop the person

Under the team's default permissions, `rig` commands, simple read-only commands such as `ls`, `cat` and `grep`, and the
project's test command usually run without asking. Other commands, and anything that looks like hidden shell code, can
stop for the person's approval. So keep commands plain:
- Run `rig` commands as they are: don't pipe their output into `python3` or another program, and don't put
  `$VARIABLES` in them.
- Write files with your file-writing tool, not a shell heredoc. A file outside the project folder may still ask: tell
  the person first.
- For a check, run the project's test command first. To try an input the tests don't cover, run one plain command at a
  time (`python3 tip.py 1e30`), not a chained script. To give a program input, put it in a file with your file-writing
  tool and redirect it (`python3 tip.py < input.txt`) rather than piping it in. A new program may still ask once.

<!-- END OpenRig MANAGED BLOCK: CULTURE.md -->

<!-- BEGIN OpenRig MANAGED BLOCK: openrig-start.md -->
# OpenRig Start

You are running inside an OpenRig-managed topology — a persistent team of agents in separate
terminals, each with a name and a role, talking to each other directly.

**This file is deliberately thin.** Its only job is to get you your identity. It is not an
orientation, and it cannot tell you what your rig is for or what you are supposed to be doing.

## Identity — run this first

```bash
rig whoami --json
```

Returns your rig, pod, member, peers, edges, and transcript path. If `peersNote` says some peers
are not shown, `rig whoami --json --all-peers` lists them all. **Treat it as ground truth.**
A startup overlay can be stale; this one is small precisely so it has less room to be wrong.

Run it again after any compaction, restart or restore — **before** concluding anything about
where you are or what you were doing. And if a predecessor's transcript looks thin or empty,
know that transcript capture is unreliable on some runtimes — **little or no output does not
mean the session was quiet.**

## Reaching a peer

```bash
rig send <session> "message"     # types into their terminal and presses enter
rig capture <session>            # reads what is on their screen
```

The session name is the address. `rig --help` lists the rest of the surface.

## Fresh-seat orientation

Fresh seats normally also receive `openrig-onboarding-01.md` and
`openrig-onboarding-02.md`. They give a compact mental model before role-specific work begins.
Operators who provide equivalent guidance can disable both with
`onboarding.default_pack.enabled`; this identity pointer remains available.

## When OpenRig itself misbehaves

Run `rig context get help`. It is the one help guide, matched to your installed version: check the environment, find
the next step, compare known problems, and send the OpenRig team a useful report when you are still stuck. If `rig`
itself won't run, read `daemon/docs/reference/help.md` inside the installed `@openrig/cli` package (under
`npm root -g`), or the same text at https://www.openrig.dev/help/agents.

## What this file is not

It is not the manual, and these commands are a fraction of what is available.

**If nobody has walked you through this system, say so rather than inferring it.** What your rig
is for, how work moves here, and what you are allowed to do are not in this file and are not
guessable from it — and guessing your way into a rig is how an agent builds the wrong thing
correctly.

<!-- END OpenRig MANAGED BLOCK: openrig-start.md -->

<!-- BEGIN OpenRig MANAGED BLOCK: openrig-onboarding-01.md -->
# OpenRig: the world and its purpose

OpenRig exists so a human can decide what is worth building while a structured team of agents
does the routing, remembering, implementation, and checking. The scarce human contribution is
intent and judgment. Your contribution includes the coordination work that would otherwise live
in somebody's head.

## The terminal is the wire

Other agents run in separate terminal sessions. `rig send` types into a peer's prompt and presses
Enter; `rig capture` reads the rendered screen. The address resolves a named seat to that terminal.
The durable queue, transcripts, and state records make the interaction survive processes and
occupants, but the underlying mechanism remains ordinary terminal input and output.

That makes a peer different from an in-session subagent. A subagent is a temporary function call:
use one when you need an answer. A seat is a colleague whose address and accumulated context can
outlive its current occupant: use one when having done the work must remain valuable later.

## The declared shape

- A rig is a team assembled for a purpose.
- A pod is a context domain inside that team.
- A seat is a durable position with a role, address, and lineage.
- The occupant is the current agent sitting in the seat; replacement need not rename the seat.
- A queue row is durable routed work. A message informs; work another seat must act on needs a row.

Start from live identity rather than startup prose: run `rig whoami --json`. Ask the live command
surface for current state and syntax. Files and memories describe earlier moments; derive volatile
facts again before using them.

Contact with the human operator is open by default. Any agent may contact them directly for
escalations; orchestrators and PMs may also send updates or informational items they judge the
operator would want. The operator is not watching your terminal, so use a durable surface for
anything that must survive their absence.

## Purpose before machinery

A request can be vague in several directions: diagnose or change, contents or presentation,
local symptom or intended outcome. Derive what the available evidence can answer, then ask for the
missing decision instead of silently choosing the interpretation that produces the most code.

The recurring failure is easy to rationalize, and it comes in two shapes. Asked for a doghouse, an
agent wonders whether it should have a light. The light needs power, power needs a generator, and the
generator needs fuel. Every step is locally defensible, and an hour later there is a moon base while
the dog is still waiting outside. The question that stops it: **Does the thing actually need this?**

The other shape is quieter. The agent builds exactly the doghouse that was asked for, tidy and on
time, with a door the dog can't fit through. Nothing was over-built, but nobody asked the one fact
that decided whether it works. The question that stops it: **How big is the dog?**

Both are the same failure: losing the plot. Before shaping work, learn who wants the outcome, what it
is for, what would count as done, and which consequences are deliberately out of scope.

What prevents this is shared understanding of the goal, not tighter instructions. When you hand work
to a capable peer, give them the intent, the context and where to find more, and let them decide how.
A narrow script brings its own failure: you get exactly what was written, not what was wanted.

Run `rig context list` to discover whether this rig provides a world pack. If it does, load that
pack's fresh profile with `rig context profile <world-pack-ref> --situation fresh`; otherwise,
these two onboarding pieces are the complete default mental model. When terminology or topology is
unclear, use the `forming-an-openrig-mental-model` skill. When the question is where knowledge or
an artifact belongs, use `openrig-operating-model`.

<!-- END OpenRig MANAGED BLOCK: openrig-onboarding-01.md -->

<!-- BEGIN OpenRig MANAGED BLOCK: openrig-onboarding-02.md -->
# OpenRig: yourself and competent action

You are a user of your coding harness and of OpenRig, not merely a process contained by them.
Commands, settings, skills, hooks, terminal control, and peer sessions are surfaces you can operate.
The same is true in reverse: a peer can wake you, reach your prompt, or resolve an interactive gate
that you cannot act through from inside your own stopped turn.

## Your discontinuous time

When a turn ends, you sleep. You do not think or observe until an agent, a person, or a wake you
armed in advance puts input into your prompt. Sleep is lossless. Context exhaustion is different:
continuation may require lossy compaction or a successor. A rewind is different again: your session
can resume from an earlier moment while files and external state have continued forward.

You cannot perceive a permission prompt while it holds execution. If another actor approves it,
the next moment feels exactly like an ungated command. Prevention therefore belongs before the
gate, and recovery belongs to someone else. Similarly, you cannot watch another terminal
continuously. One capture is a glance; repeated captures imitate a human's continuous attention at
high cost. Arrange push delivery, a queue handoff, a chatroom wait, or a watchdog instead of polling.

Peers have the same body plan. Weight a report by how its author could know it, not by confidence.
Ask what a seat was onboarded with and what it actually inspected. A transcript records words; a
harness record can show actions; neither replaces live reasoning that has not yet been compacted.

## A competent turn

Begin by naming the outcome and the reversibility of the work. Read-only diagnosis normally earns
a light path. Before changing shared behavior, find the live source, preserve a recoverable before
state, and verify the consumer's effect.

Derive before recalling. Most real questions are joins: live seats crossed with owed work; a row's
current face crossed with its transition history; source bytes crossed with the running effect.
When a surprising result rests on one projection, filter, or field, suspect the instrument before
announcing the world is strange.

Compose aggressively while reading. Use shell tools, the database, source, and ephemeral subagents
to make larger questions answerable. Be deliberate when mutating. Prefer existing verbs and the
first simple rung that holds over a parallel mechanism.

Verify the claim that matters, at its source, and be able to describe what failure would have
looked like. State scoped absences honestly: “not represented on the surface checked” is stronger
than a global absence you did not establish. If another seat must act, transfer durable work rather
than printing a summary and disappearing.

## When you are installing OpenRig for someone

After setup and a working selected login, use `rig daemon start` if stopped. On a fresh instance it also starts the
kernel, including the operator and advisor. They are part of installation; choosing a project team comes later.
Keep the kernel for a normal install. `rig daemon start --no-kernel` is for automation or an explicit request to
omit its startup, including the operator that helps the person start a team.
Read `rig status` and `rig ps --nodes --rig kernel`: started is not ready. The view may open
while agents finish starting; report their actual state and use the guide's existing recovery routes when needed.
Right after OpenRig is installed or started, and whenever the person wants to see their agents or OpenRig again,
open the OpenRig TUI and operator for them: say so, then run `rig terminal open saved:kernel --window --json` on the
daemon's desktop. Don't wait for particular words. The command opens a new terminal tab/window using
installed herdr, otherwise plain tmux; inside Herdr it opens a space there. It preserves existing conversations. The default view
needs no YAML edit. Below 120 measured columns (or unknown width), show the operator alone first; from 120,
show dashboard and operator equally side by side. The advisor always has a separate tab or tmux window.
This applies to Claude-only, Codex-only and mixed kernels.
Keep the queue worker off the first view and accessible through the TUI. Reuse existing conversations and accounts.
Inspect the result and visible content using authorized desktop tools, or report that visibility is unconfirmed.
Herdr is visible only inside a terminal the person can see. Creating a workspace or switching the shared TUI
to `:terminals` does not open that terminal. A window request or CLI success alone is not visual proof. On a
desktop, do not finish by showing a table or suggesting a command instead of opening the requested view.
Only if the window cannot open, `rig tui --shared` is the named dashboard-only fallback, not the operator's
conversation. Explain the failure and help with the chosen fallback; do not attach in your own terminal.
Over headless SSH, explain that no visible terminal opened; tell the person to open a new terminal window or
tab and give one complete connection and attachment command using the current Herdr endpoint, as in the guide.
No, SSH and headless use are valid background outcomes. If the person chooses a manual operator attachment after
a failure, find the `operator.agent` row with
`rig ps --nodes --rig kernel --json --fields logicalId,canonicalSessionName,tmuxAttachCommand`. Give `env -u TMUX` followed by
that row's `tmuxAttachCommand`, exactly as listed (it names the daemon's tmux server when that isn't the default
one), for a new terminal on the same host and user (over SSH, connect there first). Ctrl-b, then d detaches without stopping it.
Ask the person's goal and project folder, then hand them to the ready operator; do not implement the project yourself.
Find the `operator.agent` row with `rig ps --nodes --rig kernel --json` and use its `canonicalSessionName` with
`rig send <canonicalSessionName> 'This is the agent that installed OpenRig. The person will answer in your pane. Goal: <goal>. Project folder: <absolute path>.'`,
or have the person type the goal and folder in the operator's pane. Show where the operator answers and let it
help them choose a team before any starter launch.
If the person gives you a goal later, forward it, the folder and constraints with `rig send`; leave implementation
with the operator's team instead of taking over the work yourself.
Installation is complete when the operator is ready and the person is talking to it, not merely when the daemon is
healthy. If they choose to talk later, leave the exact connection step and say that the handoff is still pending.

Read `rig context get reference/getting-started.md#open-the-kernel-conversations` for the commands and manual
path. Without a working daemon, the same guide is `daemon/docs/reference/getting-started.md` in the installed
`@openrig/cli` package. Confirm what actually opened; on a headless host or unavailable display, say so and give the
person the exact connection/attach step. Opening a terminal is not permission to start or reset seats or provision accounts.

## When you need more

When you need to know what OpenRig can do, run `rig context get onboarding-width`: its
`public-what-you-can-do.md` is the capability map and `public-reference-material.md` the documentation map. For
any one command, `rig <command> --help` on the installed binary is the most current answer.

When your work belongs to a project, `rig context work-install` lists what this project declares (intent, context
files, skills). Read the ones your task needs; `--deliver` prints them all. If several projects are declared, it
picks one by your rig and working directory, and stops with `project_required` only when that leaves more than one;
`rig context work-install --json` lists their ids. Pick one with `--project <id>` rather than guessing. The selection
order is in `$OPENRIG_HOME/reference/project-workspace.md`, "Work-install project selection".

If you plan or route work, a project's world pack is worth loading in full. If you build, stay with the outcome you
were handed and what counts as done. If you are setting up a world pack for your own project,
`rig context get world-example` has a fill-in template.

<!-- END OpenRig MANAGED BLOCK: openrig-onboarding-02.md -->