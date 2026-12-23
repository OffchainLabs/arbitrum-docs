/** Run against `next start` with Chromium installed: pnpm exec playwright install chromium. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { type Browser, type Page, chromium } from 'playwright';

const baseUrl = process.env.STATIC_DOCS_TEST_URL ?? 'http://localhost:3000';
const methodPath = '/json-rpc-spike/arb_getRawBlockMetadata';
let browser: Browser;
let page: Page;

before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(new URL(methodPath, baseUrl).href, { waitUntil: 'networkidle' });
  await page.getByRole('tab', { name: 'Rust', exact: true }).click();
});

after(async () => {
  await browser?.close();
});

test('the request sample spans the same column as the Params section', async () => {
  const sample = await page.getByRole('tabpanel', { name: 'Rust' }).boundingBox();
  const params = await page.locator('section:has(> #params)').boundingBox();
  assert.ok(sample && params);
  assert.ok(Math.abs(sample.x - params.x) <= 2, `sample x ${sample.x}, params x ${params.x}`);
  assert.ok(
    Math.abs(sample.width - params.width) <= 2,
    `sample width ${sample.width}, params width ${params.width}`,
  );
});

test('the Rust request sample shows every line without horizontal scroll', async () => {
  const overflow = await page
    .getByRole('tabpanel', { name: 'Rust' })
    .locator('pre')
    .evaluate((pre) => {
      const scroller = pre.closest('[class*="overflow"]') ?? pre;
      return scroller.scrollWidth - scroller.clientWidth;
    });
  assert.ok(overflow <= 0, `the code overflows its box by ${overflow}px`);
});

test('the request sample comes before the Params section', async () => {
  const sample = await page.getByRole('tabpanel', { name: 'Rust' }).boundingBox();
  const params = await page.locator('#params').boundingBox();
  assert.ok(sample && params);
  assert.ok(sample.y + sample.height <= params.y);
});

test('the cast tab shows a cast rpc command for the method', async () => {
  await page.getByRole('tab', { name: 'cast', exact: true }).click();
  const command = await page.getByRole('tabpanel', { name: 'cast' }).locator('pre').innerText();
  assert.match(command, /^cast rpc arb_getRawBlockMetadata --raw '\["latest","latest"\]'/);
  assert.match(command, /--rpc-url https:\/\/arb1\.arbitrum\.io\/rpc$/);
});

test('the curl tab is named after the tool, like the other tabs', async () => {
  assert.equal(await page.getByRole('tab', { name: 'cURL', exact: true }).count(), 1);
  assert.equal(await page.getByRole('tab', { name: /JSON-RPC/ }).count(), 0);
});

test('the Go definition links to the method in the pinned Nitro source', async () => {
  const link = page.locator('section:has(> #go-definition) > p > a');
  assert.match(
    (await link.getAttribute('href')) ?? '',
    /^https:\/\/github\.com\/OffchainLabs\/nitro\/blob\/v[\d.]+\/execution\/gethexec\/api\.go#L\d+$/,
  );
  assert.match(await link.innerText(), /^nitro v[\d.]+ execution\/gethexec\/api\.go:\d+$/);
});
