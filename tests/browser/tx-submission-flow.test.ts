/** Run against `next start` with Chromium installed: pnpm exec playwright install chromium. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, type BrowserContextOptions, type Page, chromium } from 'playwright';

import { transactionSubmission } from '../../components/widgets/FlowDiagram/flows.generated.ts';
import { type ResolvedPath, flowPaths } from '../../components/widgets/FlowDiagram/model.ts';
import {
  WIDGET,
  baseUrl,
  counter,
  currentTitle,
  litEdges,
  litParts,
  next,
  openFlow,
  part,
  widget,
} from './flow-page.ts';

const PAGE_PATH = '/how-arbitrum-works/deep-dives/transaction-submission-flow';
const PATHS = flowPaths(transactionSubmission);
const DIRECT = PATHS[0]!;
const RETRYABLE = PATHS.find((path) => path.id === 'retryable')!;
const WIDE: BrowserContextOptions = { viewport: { width: 1440, height: 900 } };
const LAPTOP: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };
// Phone emulation: overlay scrollbars, so the page is 375px wide, and touch input.
const PHONE: BrowserContextOptions = {
  viewport: { width: 375, height: 812 },
  isMobile: true,
  hasTouch: true,
};
let browser: Browser;

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

const withFlow = (
  options: BrowserContextOptions,
  hash: string,
  run: (page: Page) => Promise<void>,
) => openFlow(browser, PAGE_PATH, options, hash, run);

const sorted = (ids: Iterable<string>) => [...new Set(ids)].sort();
const pathParts = (path: ResolvedPath) => sorted(path.steps.flatMap((step) => step.actors));
const pathEdges = (path: ResolvedPath) => sorted(path.steps.flatMap((step) => step.edges));
const tab = (page: Page, path: ResolvedPath) =>
  page.getByRole('tab', { name: path.label, exact: true });
const stepButton = (page: Page, index: number) =>
  widget(page).locator('[data-step-list] button').nth(index);

test('without JavaScript the page shows every part and the step list', async () => {
  const context = await browser.newContext({ ...WIDE, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(new URL(PAGE_PATH, baseUrl).href);
    assert.equal(
      await widget(page).locator('svg [data-part]').count(),
      transactionSubmission.actors.length,
    );
    assert.equal(await counter(page).textContent(), `Whole flow · ${DIRECT.steps.length} steps`);
    const list = widget(page).locator('[data-step-list]');
    for (const step of DIRECT.steps) {
      assert.ok(((await list.textContent()) ?? '').includes(step.summary!), step.id);
    }
  } finally {
    await context.close();
  }
});

test('on load the first path shows its whole flow: every part drawn, its parts lit, no hash', async () => {
  await withFlow(WIDE, '', async (page) => {
    assert.equal(await counter(page).textContent(), `Whole flow · ${DIRECT.steps.length} steps`);
    assert.equal(await currentTitle(page), null);
    assert.equal(
      await widget(page).locator('svg [data-part]').count(),
      transactionSubmission.actors.length,
    );
    assert.deepEqual(await litParts(page), pathParts(DIRECT));
    assert.deepEqual(await litEdges(page), pathEdges(DIRECT));
    assert.equal(new URL(page.url()).hash, '');
  });
});

test('a step in the list lights only its parts and edges, and writes its hash', async () => {
  await withFlow(WIDE, '', async (page) => {
    await stepButton(page, 4).click();
    const step = DIRECT.steps[4]!;
    assert.equal(await currentTitle(page), step.title);
    assert.equal(await counter(page).textContent(), `Step 5 of ${DIRECT.steps.length}`);
    assert.deepEqual(await litParts(page), sorted(step.actors));
    assert.deepEqual(await litEdges(page), sorted(step.edges));
    assert.equal(new URL(page.url()).hash, '#direct-step-5');
    assert.equal(await stepButton(page, 4).getAttribute('aria-current'), 'step');
  });
});

test('Next from the whole flow opens step 1; Whole flow returns and clears the hash', async () => {
  await withFlow(WIDE, '', async (page) => {
    await next(page).click();
    assert.equal(await currentTitle(page), DIRECT.steps[0]!.title);
    await widget(page).getByRole('button', { name: 'Whole flow' }).click();
    assert.equal(await currentTitle(page), null);
    await page.waitForFunction(() => window.location.hash === '');
  });
});

test('on the page, Back and Next are arrows against the sides of the map, not buttons in the strip', async () => {
  await withFlow(WIDE, '', async (page) => {
    const stage = widget(page).locator('[data-map-stage]');
    const back = stage.getByRole('button', { name: 'Back', exact: true });
    const forward = stage.getByRole('button', { name: 'Next', exact: true });
    await forward.waitFor();
    assert.equal(await widget(page).locator('[data-step-panel] button[data-step-next]').count(), 0);
    assert.equal(await widget(page).locator('[data-step-panel] button[data-step-back]').count(), 0);
    assert.equal(await back.getAttribute('aria-disabled'), 'true');

    const [map, left, right] = await Promise.all([
      widget(page).locator('[data-map-svg]').boundingBox(),
      back.boundingBox(),
      forward.boundingBox(),
    ]);
    const middle = map!.y + map!.height / 2;
    const gapLeft = map!.x - (left!.x + left!.width);
    const gapRight = right!.x - (map!.x + map!.width);
    assert.ok(gapLeft >= 0 && gapLeft <= 8, `Back is against the map: ${gapLeft}px away`);
    assert.ok(gapRight >= 0 && gapRight <= 8, `Next is against the map: ${gapRight}px away`);
    for (const arrow of [left!, right!]) {
      assert.ok(Math.abs(arrow.y + arrow.height / 2 - middle) <= 2, 'halfway up the map');
    }

    await forward.click();
    assert.equal(await counter(page).textContent(), `Step 1 of ${DIRECT.steps.length}`);
    await forward.click();
    await back.click();
    assert.equal(await counter(page).textContent(), `Step 1 of ${DIRECT.steps.length}`);
    assert.equal(await back.getAttribute('aria-disabled'), 'true');
  });
});

test('in full screen, Back and Next are buttons in the panel, and the map has no arrows', async () => {
  await withFlow(WIDE, '#direct-step-2', async (page) => {
    await widget(page).locator('[data-full-screen-toggle]').click();
    await page.locator('[data-flow-map][data-full-screen]').waitFor();
    const panel = widget(page).locator('[data-step-panel]');
    await panel.getByRole('button', { name: 'Next →' }).waitFor();
    await panel.getByRole('button', { name: '← Back' }).waitFor();
    assert.equal(await widget(page).locator('[data-map-stage] [data-step-next]').count(), 0);
    assert.equal(await widget(page).locator('[data-map-stage] [data-step-back]').count(), 0);
  });
});

for (const [name, options] of [
  ['1920×1080', { viewport: { width: 1920, height: 1080 } }],
  ['1440×900', WIDE],
  ['1280×800', LAPTOP],
] as const) {
  test(`at ${name} the full screen and zoom buttons are beside the map, not on it, on the page and in full screen`, async () => {
    await withFlow(options, '', async (page) => {
      const beside = async () => {
        const [map, full, zoom] = await Promise.all(
          ['[data-map-svg]', '[data-full-screen-toggle]', '[data-zoom-toggle]'].map((each) =>
            widget(page).locator(each).boundingBox(),
          ),
        );
        const mapEnd = map!.x + map!.width;
        assert.ok(full!.x >= mapEnd, `full screen starts at ${full!.x}, the map ends at ${mapEnd}`);
        assert.ok(zoom!.x >= mapEnd, `zoom starts at ${zoom!.x}, the map ends at ${mapEnd}`);
        assert.ok(zoom!.y >= full!.y + full!.height, 'the zoom button is below full screen');
      };
      await beside();
      await widget(page).locator('[data-full-screen-toggle]').click();
      await page.locator('[data-flow-map][data-full-screen]').waitFor();
      await beside();
    });
  });
}

test('selecting the retryable tab shows its whole flow and writes #retryable-all', async () => {
  await withFlow(WIDE, '', async (page) => {
    await tab(page, RETRYABLE).click();
    assert.equal(await tab(page, RETRYABLE).getAttribute('aria-selected'), 'true');
    assert.deepEqual(await litParts(page), pathParts(RETRYABLE));
    await page.waitForFunction(() => window.location.hash === '#retryable-all');
  });
});

test('#retryable-step-5 opens the auto-redeem step on the retryable tab', async () => {
  await withFlow(WIDE, '#retryable-step-5', async (page) => {
    assert.equal(await tab(page, RETRYABLE).getAttribute('aria-selected'), 'true');
    assert.equal(await currentTitle(page), RETRYABLE.steps[4]!.title);
  });
});

test('each path hash opens that path, and every path draws every part', async () => {
  for (const path of PATHS.slice(1)) {
    await withFlow(WIDE, `#${path.id}-all`, async (page) => {
      assert.equal(await tab(page, path).getAttribute('aria-selected'), 'true', path.id);
      assert.deepEqual(await litParts(page), pathParts(path), path.id);
      assert.equal(
        await widget(page).locator('svg [data-part]').count(),
        transactionSubmission.actors.length,
      );
    });
  }
});

test('on every path, every step number shows on a map badge', async () => {
  await withFlow(WIDE, '', async (page) => {
    for (const path of PATHS) {
      await tab(page, path).click();
      const texts = await widget(page)
        .locator('svg [data-badge]')
        .evaluateAll((badges) => badges.map((badge) => badge.textContent ?? ''));
      // A step that lights three edges shows its number on all three.
      const numbers = [...new Set(texts.flatMap((text) => text.split(', ').map(Number)))].sort(
        (a, b) => a - b,
      );
      assert.deepEqual(
        numbers,
        path.steps.map((_, i) => i + 1),
        path.id,
      );
    }
  });
});

test('a click on a badge opens the first step it lists', async () => {
  await withFlow(WIDE, '', async (page) => {
    const badge = widget(page).locator('svg [data-badge="edge:feed"]');
    const first = Number(((await badge.textContent()) ?? '').split(', ')[0]);
    await badge.click();
    assert.equal(await currentTitle(page), DIRECT.steps[first - 1]!.title);
  });
});

test('a part opens its card; Escape closes the card, then returns to the whole flow', async () => {
  await withFlow(WIDE, '#direct-step-2', async (page) => {
    const seq = transactionSubmission.actors.find((actor) => actor.id === 'seq')!;
    await part(page, 'seq').click();
    const card = widget(page).locator('[data-component-card]');
    await card.getByRole('heading', { name: seq.label }).waitFor();
    assert.equal(await part(page, 'seq').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    await card.waitFor({ state: 'detached' });
    assert.equal(await currentTitle(page), DIRECT.steps[1]!.title);
    await page.keyboard.press('Escape');
    assert.equal(await currentTitle(page), null);
  });
});

const focusIn = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (!active) return null;
    if (active.closest('[data-component-card]')) return `card ${active.tagName.toLowerCase()}`;
    return active.getAttribute('data-part') ? `part ${active.getAttribute('data-part')}` : null;
  });

test('from the keyboard alone, a part card takes focus, Tab reaches Close, and focus returns to the part', async () => {
  await withFlow(WIDE, '', async (page) => {
    await part(page, 'rollup').focus();
    await page.keyboard.press('Enter');
    const card = widget(page).locator('[data-component-card]');
    await card.getByRole('heading', { name: 'Rollup' }).waitFor();
    assert.equal(await focusIn(page), 'card h3');
    await page.keyboard.press('Tab');
    assert.equal(await focusIn(page), 'card button');
    await page.keyboard.press('Enter');
    await card.waitFor({ state: 'detached' });
    assert.equal(await focusIn(page), 'part rollup');
    // Escape from inside the card also gives focus back to the part.
    await page.keyboard.press('Enter');
    await card.getByRole('heading', { name: 'Rollup' }).waitFor();
    await page.keyboard.press('Escape');
    await card.waitFor({ state: 'detached' });
    assert.equal(await focusIn(page), 'part rollup');
  });
});

test('the card opens on the side of the map away from its part', async () => {
  await withFlow(WIDE, '', async (page) => {
    for (const id of ['you-child', 'challenge']) {
      await part(page, id).click();
      const card = (await widget(page).locator('[data-component-card]').boundingBox())!;
      const node = (await part(page, id).boundingBox())!;
      assert.ok(
        card.x + card.width < node.x || node.x + node.width < card.x,
        `${id}: card overlaps its part`,
      );
      await part(page, id).click();
    }
  });
});

test('ArrowRight on a focused tab selects the next path, and does not step', async () => {
  await withFlow(WIDE, '#direct-step-2', async (page) => {
    await tab(page, DIRECT).focus();
    await page.keyboard.press('ArrowRight');
    const second = PATHS[1]!;
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), second.label);
    assert.equal(await tab(page, second).getAttribute('aria-selected'), 'true');
    // A new path opens on its whole flow, not on step 3 of the old one.
    assert.equal(await currentTitle(page), null);
  });
});

test('ArrowRight and ArrowLeft step while focus is inside the widget', async () => {
  await withFlow(WIDE, '', async (page) => {
    await widget(page).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await currentTitle(page), DIRECT.steps[0]!.title);
    await page.keyboard.press('ArrowRight');
    assert.equal(await currentTitle(page), DIRECT.steps[1]!.title);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await currentTitle(page), DIRECT.steps[0]!.title);
  });
});

test('the finality track links each level, and marks the level a step reaches', async () => {
  const index = DIRECT.steps.findIndex((step) => step.id === 'finalize');
  await withFlow(WIDE, `#direct-step-${index + 1}`, async (page) => {
    const track = widget(page).getByRole('list', { name: 'Finality' });
    assert.equal(await track.getByRole('link').count(), 3);
    const current = track.locator('[aria-current="step"]');
    assert.match((await current.textContent()) ?? '', /Hard finality/);
  });
});

test('the submit step has "What happens" and "If it fails" tabs with this flow\'s labels', async () => {
  await withFlow(WIDE, '#direct-step-1', async (page) => {
    await widget(page).getByRole('tab', { name: 'If it fails' }).click();
    await widget(page).getByText('What you see.', { exact: true }).waitFor();
  });
});

test('at 1440×900 the whole map shows without scrolling sideways', async () => {
  await withFlow(WIDE, '', async (page) => {
    const scroll = await widget(page)
      .locator('[data-map-svg]')
      .evaluate((svg) => {
        const box = svg.parentElement!;
        return { scroll: box.scrollWidth, client: box.clientWidth };
      });
    assert.ok(scroll.scroll <= scroll.client + 1, JSON.stringify(scroll));
  });
});

test('at 375px the page does not scroll sideways; the map scrolls inside its frame', async () => {
  await withFlow(PHONE, '', async (page) => {
    const page_ = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    assert.ok(page_.scroll <= page_.client, JSON.stringify(page_));
    const frame = await widget(page)
      .locator('[data-map-svg]')
      .evaluate((svg) => svg.parentElement!.scrollWidth > svg.parentElement!.clientWidth);
    assert.ok(frame, 'the map frame scrolls');
  });
});

/** Rects of the current step's lit parts and of the step strip and the key, in viewport pixels. */
const onScreen = (page: Page) =>
  widget(page).evaluate((root) => {
    const rect = (el: Element) => {
      const { top, bottom, left, right } = el.getBoundingClientRect();
      return { top, bottom, left, right };
    };
    return {
      parts: [...root.querySelectorAll('[data-part][data-lit]')].map(rect),
      strip: rect(root.querySelector('[data-step-panel]')!),
      key: rect(root.querySelector('[data-map-key]')!),
      map: rect(root.querySelector('[data-map-frame]')!),
      height: window.innerHeight,
    };
  });

for (const [name, options] of [
  ['1440×900', WIDE],
  ['1280×800', LAPTOP],
  ['375px', PHONE],
] as const) {
  test(`at ${name}, after Next every lit part is on screen, and the step strip covers neither the map nor the key`, async () => {
    await withFlow(options, '#retryable-step-7', async (page) => {
      await next(page).click();
      await page.waitForFunction(() => window.location.hash === '#retryable-step-8');
      // The step's parts scroll into view, smoothly unless reduced motion.
      await page.waitForTimeout(400);
      const seen = await onScreen(page);
      assert.ok(seen.key.top >= seen.map.bottom, 'the key is under the map');
      // Under the key, or in a column beside the map on a wide, short screen.
      assert.ok(
        seen.strip.top >= seen.key.bottom || seen.strip.left >= seen.map.right,
        `the step strip covers the map or the key: ${JSON.stringify(seen)}`,
      );
      for (const box of seen.parts) {
        assert.ok(
          box.bottom > 0 && box.top < seen.height,
          `lit part off screen: ${JSON.stringify(box)}`,
        );
      }
    });
  });
}

const toggle = (page: Page) => widget(page).locator('[data-full-screen-toggle]');

/**
 * Full screen keeps every part of the widget: the tabs, strip, finality track, step list and key.
 * The caption over the map repeats the strip, and a landscape phone hides it.
 */
async function assertAllOfTheWidget(page: Page) {
  for (const locator of [
    widget(page).getByRole('tab').first(),
    next(page),
    widget(page).locator('[data-step-detail] [data-step-title]'),
    widget(page).getByText('Finality:'),
    widget(page).locator('[data-step-list]'),
    widget(page).getByRole('list', { name: 'Key' }),
  ]) {
    assert.ok(await locator.isVisible(), `${locator} shows in full screen`);
  }
  assert.equal(
    await widget(page).locator('[data-step-list] button').count(),
    RETRYABLE.steps.length,
  );
}

for (const [name, viewport] of [
  ['1920×1080', { width: 1920, height: 1080 }],
  ['1440×900', { width: 1440, height: 900 }],
  ['1024×768', { width: 1024, height: 768 }],
  ['768×1024', { width: 768, height: 1024 }],
  ['844×390', { width: 844, height: 390 }],
] as const) {
  test(`full screen at ${name} fits the screen: the widget does not scroll, the map fits its frame`, async () => {
    await withFlow({ viewport }, '#retryable-step-8', async (page) => {
      await toggle(page).click();
      await page.locator('[data-flow-map][data-full-screen]').waitFor();
      const fit = await widget(page).evaluate((root) => {
        const frame = root.querySelector('[data-map-frame]')!;
        const next = root.querySelector('[data-step-next]')!.getBoundingClientRect();
        return {
          root: root.scrollHeight - root.clientHeight,
          frameX: frame.scrollWidth - frame.clientWidth,
          frameY: frame.scrollHeight - frame.clientHeight,
          next: next.bottom <= window.innerHeight,
        };
      });
      assert.deepEqual(fit, { root: 0, frameX: 0, frameY: 0, next: true });
      await assertAllOfTheWidget(page);
      // The toggle sits in the map's top right corner, on screen.
      const [button, stage] = await Promise.all([
        toggle(page).boundingBox(),
        widget(page).locator('[data-map-stage]').boundingBox(),
      ]);
      assert.ok(button!.y - stage!.y <= 12, 'the toggle is at the top of the map');
      assert.ok(stage!.x + stage!.width - (button!.x + button!.width) <= 12, 'and at its right');
      assert.ok(button!.y >= 0 && button!.y + button!.height <= viewport.height);
      // A size container that lands in an auto row collapses to nothing, and still "fits".
      const map = await widget(page).locator('[data-map-svg]').boundingBox();
      assert.ok(map!.width >= 300, `the map draws ${map!.width}px wide`);
      // The caption sits above the map, never on it, and gives way on a landscape phone.
      const caption = widget(page).locator('[data-step-caption]');
      assert.equal(await caption.isVisible(), viewport.height > 500);
      if (viewport.height > 500) {
        const [above, frame] = await Promise.all([
          caption.boundingBox(),
          widget(page).locator('[data-map-frame]').boundingBox(),
        ]);
        assert.ok(above!.y + above!.height <= frame!.y, 'the caption ends above the map');
      }
    });
  });
}

test('full screen on a phone keeps the map readable: it scrolls sideways in its frame only', async () => {
  await withFlow(PHONE, '#retryable-step-8', async (page) => {
    await toggle(page).click();
    await page.locator('[data-flow-map][data-full-screen]').waitFor();
    const fit = await widget(page).evaluate((root) => {
      const frame = root.querySelector('[data-map-frame]')!;
      return {
        root: root.scrollHeight - root.clientHeight,
        sideways: frame.scrollWidth > frame.clientWidth,
        frameY: frame.scrollHeight - frame.clientHeight,
      };
    });
    assert.deepEqual(fit, { root: 0, sideways: true, frameY: 0 });
    await assertAllOfTheWidget(page);
  });
});

test('in full screen the step text and the step list scroll as one, and a new step reads from its start', async () => {
  await withFlow(WIDE, '#retryable-step-8', async (page) => {
    await toggle(page).click();
    await page.locator('[data-flow-map][data-full-screen]').waitFor();
    const detail = widget(page).locator('[data-step-panel] [data-step-detail]');
    assert.equal(await detail.locator('[data-step-list]').count(), 1);
    assert.equal(await widget(page).locator('[data-map-below]').count(), 0);
    // Scroll to the list and pick a step there: the panel returns to that step's text.
    await detail.evaluate((area) => area.scrollTo({ top: area.scrollHeight }));
    await widget(page).locator('[data-step-list] button').nth(2).click();
    await page.waitForFunction(() => window.location.hash === '#retryable-step-3');
    await page.waitForFunction(
      () => document.querySelector('[data-step-panel] [data-step-detail]')!.scrollTop === 0,
    );
    assert.equal(
      await widget(page).locator('[data-step-caption]').textContent(),
      `3${RETRYABLE.steps[2]!.summary}`,
    );
  });
});

test('in full screen Escape closes a card first, then leaves full screen where the page was', async () => {
  await withFlow(WIDE, '#retryable-step-8', async (page) => {
    const scrollY = await page.evaluate(() => window.scrollY);
    await toggle(page).click();
    await page.locator('[data-flow-map][data-full-screen]').waitFor();
    assert.equal(await toggle(page).getAttribute('aria-label'), 'Exit full screen');
    await part(page, 'seq').click();
    await page.getByRole('button', { name: 'Close', exact: true }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('button', { name: 'Close', exact: true }).count(), 0);
    assert.equal(await page.locator('[data-flow-map][data-full-screen]').count(), 1);
    await page.keyboard.press('Escape');
    await page.locator('[data-flow-map][data-full-screen]').waitFor({ state: 'detached' });
    // Full screen leaves the step alone, and the page where it was.
    assert.equal(await currentTitle(page), RETRYABLE.steps[7]!.title);
    assert.equal(await page.evaluate(() => window.scrollY), scrollY);
  });
});

const TOC = '#nd-toc';
const SEQUENCER_PAGE = '/how-arbitrum-works/deep-dives/sequencer';

/** The widget's left edge and width, and the width of the block that holds it. */
function widgetBox(page: Page) {
  return widget(page).evaluate((root) => {
    const box = root.getBoundingClientRect();
    return {
      left: box.left + window.scrollX,
      width: box.width,
      column: root.closest('.prose')!.clientWidth,
    };
  });
}

for (const [name, options] of [
  ['1440×900', WIDE],
  ['1280×800', LAPTOP],
] as const) {
  test(`at ${name} the diagram takes the table of contents column at every scroll position`, async () => {
    await withFlow(options, '', async (page) => {
      assert.equal(await page.locator(TOC).isVisible(), false, 'the table of contents shows');
      const top = await widgetBox(page);
      assert.ok(top.width > 900, `the widget is ${top.width}px wide`);
      assert.ok(top.width > top.column, 'the widget is no wider than the page text');
      const sizes = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      // The scrollbar gutter that app/global.css keeps is in `clientWidth` and not in `scrollWidth`.
      assert.ok(sizes.scrollWidth <= sizes.clientWidth, 'the page scrolls sideways');
      assert.ok(top.left + top.width <= sizes.scrollWidth, 'the widget leaves the page');
      for (const block of ['center', 'end'] as const) {
        await widget(page).evaluate((root, where) => root.scrollIntoView({ block: where }), block);
        assert.deepEqual(await widgetBox(page), top, `scrolled to ${block}`);
        assert.equal(await page.locator(TOC).isVisible(), false, `scrolled to ${block}`);
      }
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
      );
      assert.deepEqual(await widgetBox(page), top, 'scrolled to the page end');
    });
  });
}

test('at 1440×900 a page without a flow diagram shows its table of contents', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await context.newPage();
    await page.goto(new URL(SEQUENCER_PAGE, baseUrl).href);
    await page.locator(TOC).getByRole('link').first().waitFor();
    assert.ok((await page.locator(TOC).boundingBox())!.width > 0);
  } finally {
    await context.close();
  }
});

const previewCard = (page: Page) => page.locator('a[target="_blank"]', { hasText: 'Preview' });

test("the docs link on a part card previews that part's page", async () => {
  await withFlow(WIDE, '', async (page) => {
    await part(page, 'seq').click();
    await widget(page).getByRole('link', { name: 'Read the docs page' }).hover();
    await previewCard(page).waitFor();
    assert.equal(await previewCard(page).getAttribute('href'), SEQUENCER_PAGE);
  });
});

const DETAIL_INDEX = DIRECT.steps.findIndex((step) => step.detail);
const DETAIL_STEPS = DIRECT.steps[DETAIL_INDEX]?.detail?.flow.steps.length ?? 0;
// The PGA round view covers ordering and execution, so its last Next skips to Fast Feed.
const LANDING_INDEX = DIRECT.steps.findIndex((step) => step.id === 'fast-feed');
// The picture of a detail flow that has a scene.
const SCENE = 'svg[role="img"]';

const DETAIL_HASH = `#direct-step-${DETAIL_INDEX + 1}`;
// The mouse trigger on the map, on the part the detail flow looks inside.
const mapTrigger = (page: Page) => widget(page).locator('svg [data-detail-trigger]');
const hashIs = (page: Page, hash: string) =>
  page.waitForFunction((want) => window.location.hash === want, hash);

async function openDetail(page: Page) {
  await widget(page)
    .getByRole('button', { name: /^Look inside/ })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  return dialog;
}

const focusIsOnNext = (page: Page) =>
  page.evaluate(
    (selector) =>
      document.activeElement ===
      document.querySelector(selector)!.querySelector('[data-step-next]'),
    WIDGET,
  );

test('the detail dialog shows a scene, and each Next describes its stage', async () => {
  const { steps, scene } = DIRECT.steps[DETAIL_INDEX]!.detail!.flow;
  assert.ok(scene, 'the detail flow has a scene');
  const alts = steps.map((step) => scene.stages[step.id]!.alt);
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    for (let index = 0; index < DETAIL_STEPS; index++) {
      if (index > 0) await dialog.getByRole('button', { name: 'Next →' }).click();
      assert.equal(await dialog.locator(SCENE).getAttribute('aria-label'), alts[index]);
    }
  });
});

test('the last detail Next closes the dialog on Fast Feed, with focus on Next', async () => {
  assert.equal(DIRECT.steps[DETAIL_INDEX]!.detail!.next, 'fast-feed');
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    const button = dialog.getByRole('button', { name: 'Next →' });
    for (let index = 1; index < DETAIL_STEPS; index++) await button.click();
    await button.click();
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await currentTitle(page), DIRECT.steps[LANDING_INDEX]!.title);
    await page.waitForFunction(
      (index) => window.location.hash === `#direct-step-${index}`,
      LANDING_INDEX + 1,
    );
    assert.ok(await focusIsOnNext(page), 'focus is not on Next');
  });
});

test('ArrowRight in the detail dialog steps only the dialog', async () => {
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    await page.keyboard.press('ArrowRight');
    assert.match((await dialog.textContent()) ?? '', /Step 2 of/);
    assert.equal(new URL(page.url()).hash, `${DETAIL_HASH}-detail`);
  });
});

test('Tab and Shift+Tab keep focus inside the detail dialog', async () => {
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    await openDetail(page);
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let press = 0; press < 12; press++) {
        await page.keyboard.press(key);
        const inside = await page.evaluate(
          () => !!document.querySelector('[role="dialog"]')?.contains(document.activeElement),
        );
        assert.ok(inside, `focus left the dialog after ${press + 1} ${key}`);
      }
    }
  });
});

test('Escape closes the detail dialog and returns focus to its opener', async () => {
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    const opener = await page.evaluate(() => document.activeElement?.textContent ?? '');
    assert.match(opener, /^Look inside/);
    assert.equal(await currentTitle(page), DIRECT.steps[DETAIL_INDEX]!.title);
  });
});

test('the page behind the detail dialog is hidden from assistive technology', async () => {
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    // The page's own Next is still in the DOM, but only the dialog's is in the accessibility tree.
    assert.equal(await page.getByRole('button', { name: 'Next →' }).count(), 1);
    assert.equal(await dialog.getByRole('button', { name: 'Next →' }).count(), 1);
  });
});

test('Escape in the detail dialog closes only the dialog, not full screen', async () => {
  await withFlow(WIDE, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    await toggle(page).click();
    await page.locator('[data-flow-map][data-full-screen]').waitFor();
    const dialog = await openDetail(page);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await toggle(page).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-flow-map][data-full-screen]').count(), 1);
  });
});

test('a click on the backdrop closes the detail dialog', async () => {
  await withFlow(LAPTOP, `#direct-step-${DETAIL_INDEX + 1}`, async (page) => {
    const dialog = await openDetail(page);
    await page.mouse.click(5, 5);
    await dialog.waitFor({ state: 'detached' });
  });
});

/** The zoom group's scale, read from its computed CSS transform. */
const zoomScale = (page: Page) =>
  widget(page)
    .locator('[data-map-zoom]')
    .evaluate((g) => new DOMMatrixReadOnly(getComputedStyle(g).transform).a);
const zoomToggle = (page: Page) => widget(page).locator('[data-zoom-toggle]');

test('a step zooms the map to its parts; the whole flow and zoom off show the whole map', async () => {
  await withFlow(WIDE, '#retryable-step-4', async (page) => {
    await page.waitForFunction(
      () =>
        new DOMMatrixReadOnly(
          getComputedStyle(document.querySelector('[data-map-zoom]')!).transform,
        ).a > 1,
    );
    assert.ok((await zoomScale(page)) > 1, 'the step zooms in');
    assert.equal(await zoomToggle(page).getAttribute('aria-pressed'), 'true');
    // Every lit part sits inside the map as drawn.
    const inside = await widget(page).evaluate((root) => {
      const map = root.querySelector('[data-map-svg]')!.getBoundingClientRect();
      return [...root.querySelectorAll('[data-part][data-lit] rect')].every((rect) => {
        const box = rect.getBoundingClientRect();
        return (
          box.left >= map.left - 1 &&
          box.right <= map.right + 1 &&
          box.top >= map.top - 1 &&
          box.bottom <= map.bottom + 1
        );
      });
    });
    assert.ok(inside, 'lit parts are inside the map');
    await zoomToggle(page).click();
    assert.equal(await zoomToggle(page).getAttribute('aria-pressed'), 'false');
    assert.equal(await zoomScale(page), 1);
    await zoomToggle(page).click();
    await widget(page).getByRole('button', { name: 'Whole flow' }).first().click();
    assert.equal(await zoomScale(page), 1);
  });
});

test('on a phone the map keeps its scale and scrolls sideways to the step', async () => {
  await withFlow(PHONE, '#retryable-step-4', async (page) => {
    assert.equal(await zoomScale(page), 1);
  });
});

test('the map shows a detail trigger on the Sequencer on the detail step only', async () => {
  assert.equal(DIRECT.steps[DETAIL_INDEX]!.detail!.actor, 'seq');
  await withFlow(WIDE, '', async (page) => {
    assert.equal(await mapTrigger(page).count(), 0, 'whole flow');
    await next(page).click();
    for (let index = 0; index < DIRECT.steps.length; index++) {
      if (index > 0) await next(page).click();
      const want = index === DETAIL_INDEX ? 1 : 0;
      assert.equal(await mapTrigger(page).count(), want, `step ${index + 1}`);
    }
  });
  await withFlow(WIDE, DETAIL_HASH, async (page) => {
    assert.equal(await mapTrigger(page).getAttribute('data-detail-trigger'), 'seq');
    const trigger = (await mapTrigger(page).boundingBox())!;
    const box = (await part(page, 'seq').locator('rect').nth(1).boundingBox())!;
    const overlapX = trigger.x < box.x + box.width && trigger.x + trigger.width > box.x;
    const overlapY = trigger.y < box.y + box.height && trigger.y + trigger.height > box.y;
    assert.ok(overlapX && overlapY, 'the trigger is not on the Sequencer box');
    const badge = (await widget(page).locator('svg [data-badge][data-current]').boundingBox())!;
    const apart =
      trigger.x >= badge.x + badge.width ||
      trigger.x + trigger.width <= badge.x ||
      trigger.y >= badge.y + badge.height ||
      trigger.y + trigger.height <= badge.y;
    assert.ok(apart, 'the trigger covers the step badge');
  });
});

test('a click on the map trigger opens the detail dialog and adds -detail to the hash', async () => {
  await withFlow(WIDE, DETAIL_HASH, async (page) => {
    await mapTrigger(page).click();
    await page.getByRole('dialog').waitFor();
    await hashIs(page, `${DETAIL_HASH}-detail`);
    assert.equal(await widget(page).locator('[data-part="seq"][aria-pressed="true"]').count(), 0);
  });
});

test('the map trigger blinks until the reader opens the detail once', async () => {
  await withFlow(WIDE, DETAIL_HASH, async (page) => {
    assert.equal(await mapTrigger(page).getAttribute('data-blink'), '');
    await mapTrigger(page).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await mapTrigger(page).getAttribute('data-blink'), null);
  });
});

test('a -detail hash opens the dialog on load, and a close removes the suffix', async () => {
  await withFlow(WIDE, `${DETAIL_HASH}-detail`, async (page) => {
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await currentTitle(page), DIRECT.steps[DETAIL_INDEX]!.title);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await hashIs(page, DETAIL_HASH);
  });
});

test('the panel button also writes the -detail hash', async () => {
  await withFlow(WIDE, DETAIL_HASH, async (page) => {
    await openDetail(page);
    await hashIs(page, `${DETAIL_HASH}-detail`);
  });
});

test('a -detail hash on a step with no detail shows the step and no dialog', async () => {
  const plain = DIRECT.steps.findIndex((step) => !step.detail);
  await withFlow(WIDE, `#direct-step-${plain + 1}-detail`, async (page) => {
    assert.equal(await currentTitle(page), DIRECT.steps[plain]!.title);
    assert.equal(await page.getByRole('dialog').count(), 0);
  });
});
