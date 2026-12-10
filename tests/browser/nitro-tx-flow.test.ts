/** Run against `next start` with Chromium installed: pnpm exec playwright install chromium. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, type BrowserContextOptions, type Page, chromium } from 'playwright';

import { transactionLifecycle } from '../../components/widgets/FlowDiagram/flows.generated.ts';
import { counter, currentTitle, litParts, next, openFlow, widget } from './flow-page.ts';

const PAGE_PATH = '/how-arbitrum-works/deep-dives/nitro-transaction-flow';
const STEPS = transactionLifecycle.steps;
const WIDE: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };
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

test('a flow with one path has no tabs and opens on its whole flow', async () => {
  await withFlow(WIDE, '', async (page) => {
    assert.equal(await widget(page).getByRole('tab').count(), 0);
    assert.equal(await counter(page).textContent(), `Whole flow · ${STEPS.length} steps`);
    assert.deepEqual(
      await litParts(page),
      [...new Set(STEPS.flatMap((step) => step.actors))].sort(),
    );
  });
});

test('opens the step named in #step-4', async () => {
  await withFlow(WIDE, '#step-4', async (page) => {
    assert.equal(await currentTitle(page), STEPS[3]!.title);
  });
});

test('Next updates the hash to #step-2', async () => {
  await withFlow(WIDE, '#step-1', async (page) => {
    await next(page).click();
    await page.waitForFunction(() => window.location.hash === '#step-2');
    assert.equal(await currentTitle(page), STEPS[1]!.title);
  });
});

test('a heading hash does not reset the step', async () => {
  await withFlow(WIDE, '#step-3', async (page) => {
    await page.evaluate(() => {
      window.location.hash = '#related-pages';
    });
    await page.waitForFunction(() => window.location.hash === '#related-pages');
    assert.equal(await currentTitle(page), STEPS[2]!.title);
  });
});

test('ArrowRight steps only when focus is inside the widget', async () => {
  await withFlow(WIDE, '#step-1', async (page) => {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('ArrowRight');
    assert.equal(await currentTitle(page), STEPS[0]!.title);
    await widget(page).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await currentTitle(page), STEPS[1]!.title);
  });
});

test('Space scrolls the page while focus is on the page body', async () => {
  await withFlow(WIDE, '', async (page) => {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const start = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Space');
    await page
      .waitForFunction((from) => window.scrollY > from, start, { timeout: 5_000 })
      .catch(() => undefined);
    assert.ok((await page.evaluate(() => window.scrollY)) > start);
  });
});

test('Next on the last step does nothing, and keeps focus', async () => {
  await withFlow(WIDE, `#step-${STEPS.length}`, async (page) => {
    await next(page).focus();
    await page.keyboard.press('Enter');
    assert.equal(await currentTitle(page), STEPS.at(-1)!.title);
    assert.ok(await widget(page).evaluate((root) => root.contains(document.activeElement)));
  });
});

test('the failure text shows on the "If it fails" tab, the flag in the footer', async () => {
  assert.ok(STEPS[0]!.failure && STEPS[0]!.flag);
  await withFlow(WIDE, '#step-1', async (page) => {
    const term = page.getByText('What the operator sees.', { exact: true });
    assert.equal(await term.count(), 0);
    const flag = widget(page).locator('[data-step-detail] code', { hasText: STEPS[0]!.flag! });
    assert.ok(await flag.isVisible(), 'the flag is in the footer on the first tab');
    await widget(page).getByRole('tab', { name: 'If it fails' }).click();
    await term.waitFor();
    assert.ok(await page.getByText('Recovery.', { exact: true }).isVisible());
  });
});

test('arrow keys on the step tabs switch tabs and do not step the diagram', async () => {
  await withFlow(WIDE, '#step-1', async (page) => {
    await widget(page).getByRole('tab', { name: 'What happens' }).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(
      await widget(page).getByRole('tab', { name: 'If it fails' }).getAttribute('aria-selected'),
      'true',
    );
    assert.equal(await currentTitle(page), STEPS[0]!.title);
  });
});

test('the legend names both chains', async () => {
  await withFlow(WIDE, '', async (page) => {
    const legend = (await widget(page).getByRole('list', { name: 'Key' }).textContent()) ?? '';
    assert.match(legend, /Child chain/);
    assert.match(legend, /Parent chain/);
  });
});
