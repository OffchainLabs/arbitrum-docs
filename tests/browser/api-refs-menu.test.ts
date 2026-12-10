/** Run against `next start` with Chromium installed: pnpm exec playwright install chromium. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, type Locator, type Page, chromium } from 'playwright';

const baseUrl = process.env.STATIC_DOCS_TEST_URL ?? 'http://localhost:3000';
const methodPath = '/json-rpc-spike/arbdebug_pricingModel';
const otherSectionPath = '/how-arbitrum-works/inside-arbitrum-nitro';
let browser: Browser;

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

async function open(path: string): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(new URL(path, baseUrl).href, { waitUntil: 'networkidle' });
  return page;
}

function sidebarMethodLinks(page: Page): Locator {
  return page.locator(`aside a[href="${methodPath}"]:visible`);
}

test('a method page lists each method once, in the section tree', async () => {
  const page = await open(methodPath);
  try {
    assert.equal(await sidebarMethodLinks(page).count(), 1);
    const apiRefs = page.locator('aside').getByRole('link', { name: 'API Refs', exact: true });
    assert.equal(await apiRefs.getAttribute('data-active'), 'true');
  } finally {
    await page.close();
  }
});

test('another section opens the method list from the API Refs menu', async () => {
  const page = await open(otherSectionPath);
  try {
    assert.equal(await sidebarMethodLinks(page).count(), 0);
    await page.locator('aside').getByRole('button', { name: 'API Refs', exact: true }).click();
    await sidebarMethodLinks(page).waitFor({ state: 'visible' });
    assert.equal(await sidebarMethodLinks(page).count(), 1);
  } finally {
    await page.close();
  }
});
