import type { Browser, BrowserContextOptions, Locator, Page } from 'playwright';

export const baseUrl = process.env.STATIC_DOCS_TEST_URL ?? 'http://localhost:3000';
export const WIDGET = '[data-flow-map]';

/**
 * Opens a flow page with reduced motion and waits until React has hydrated the widget. The server
 * renders the same map, so without the wait a click can land before React handles it.
 */
export async function openFlow(
  browser: Browser,
  path: string,
  options: BrowserContextOptions,
  hash: string,
  run: (page: Page) => Promise<void>,
) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  try {
    await page.goto(new URL(path + hash, baseUrl).href);
    await page.waitForFunction((selector) => {
      const root = document.querySelector(selector);
      return !!root && Object.keys(root).some((key) => key.startsWith('__reactFiber'));
    }, WIDGET);
    // The widget reads the hash in an effect after hydration.
    if (hash) await page.waitForFunction((want) => window.location.hash === want, hash);
    await run(page);
  } finally {
    await context.close();
  }
}

export const widget = (page: Page) => page.locator(WIDGET);

/** "Whole flow · 8 steps" or "Step 3 of 8". */
export const counter = (page: Page) => widget(page).locator('[data-step-panel] nav [aria-live]');

/** The current step's title, without its number, or null for the whole flow. */
export async function currentTitle(page: Page): Promise<string | null> {
  const title = widget(page).locator('[data-step-detail] [data-step-title]');
  if ((await title.count()) === 0) return null;
  return title.textContent();
}

export const part = (page: Page, id: string): Locator =>
  widget(page).locator(`svg [data-part="${id}"]`);

/** The ids of the parts the map lights. */
export async function litParts(page: Page): Promise<string[]> {
  return widget(page)
    .locator('svg [data-part][data-lit]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-part')!).sort());
}

export async function litEdges(page: Page): Promise<string[]> {
  return widget(page)
    .locator('svg [data-edge][data-lit]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-edge')!).sort());
}

/** Next: an arrow on the right of the map on the page, a button in the panel in full screen. */
export const next = (page: Page) => widget(page).locator('[data-step-next]');
