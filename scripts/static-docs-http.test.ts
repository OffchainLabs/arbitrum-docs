/** Run against `next start` after a production build; CI's Build job supplies the URL. */
import assert from 'node:assert/strict';
import test from 'node:test';

import { appName, gitConfig } from '../lib/shared.ts';

const baseUrl = process.env.STATIC_DOCS_TEST_URL;
const livePath = '/run-a-node/start-here';
const liveMirror = `/llms.mdx/docs${livePath}/content.md`;
const documentOnly = (html: string): string => {
  let previous: string;
  let current = html;
  do {
    previous = current;
    current = current.replace(/<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi, '');
  } while (current !== previous);
  return current;
};
const get = (path: string, options?: RequestInit): Promise<Response> =>
  fetch(new URL(path, baseUrl), options);

const head = async (path: string): Promise<string> => {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  return await response.text();
};
const tag = (html: string, pattern: RegExp): string | undefined => html.match(pattern)?.[1];
const title = (html: string): string | undefined => tag(html, /<title>([^<]*)<\/title>/);
const meta = (html: string, name: string): string | undefined =>
  tag(html, new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`));
// The instant behind the page body's "Last updated on …" line, which `generateMetadata` reads from
// the same `lastModified` value as `article:modified_time`. Scripts are stripped first: the flight
// payload repeats this markup, so matching the raw document would find a date on a page that
// rendered no line at all.
const bodyLastModified = (html: string): string | undefined =>
  tag(documentOnly(html), /Last updated on[\s\S]{0,40}?<time[^>]*datetime="([^"]*)"/i);
/**
 * `article:modified_time` is present if and only if the body rendered its "Last updated on" line,
 * and carries the same instant. A shallow checkout, such as CI's, renders neither, so asserting the
 * equivalence keeps the check meaningful there.
 */
const assertModifiedTimeMatchesBody = (html: string, label: string): void => {
  const modified = meta(html, 'article:modified_time');
  const rendered = bodyLastModified(html);
  assert.equal(
    modified !== undefined,
    rendered !== undefined,
    `${label}: article:modified_time is ${modified}, the body's "Last updated on" time is ${rendered}`,
  );
  if (modified !== undefined) {
    assert.ok(!Number.isNaN(Date.parse(modified)), `${label}: unparseable instant ${modified}`);
    assert.equal(modified, rendered, label);
  }
};

test('built static docs routing', { skip: !baseUrl }, async (t) => {
  await t.test('a docs page is prerendered HTML unless Accept prefers markdown', async () => {
    for (const accept of [
      'text/html',
      '*/*',
      'text/plain',
      'text/html, text/markdown;q=0.5',
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    ]) {
      const response = await get(livePath, { headers: { accept } });
      assert.equal(response.status, 200, accept);
      assert.match(response.headers.get('cache-control') ?? '', /s-maxage=/, accept);
      assert.match(response.headers.get('content-type') ?? '', /text\/html/, accept);
      assert.match(documentOnly(await response.text()), /Copy Markdown/, accept);
    }
  });

  await t.test('a page URL serves its markdown mirror when Accept prefers markdown', async () => {
    for (const [path, twin] of [
      [livePath, `${livePath}.md`],
      ['/', '/index.md'],
      ['/oracles/DIA/dia', '/oracles/DIA/dia.md'],
    ]) {
      const expected = await (await get(twin)).text();
      for (const accept of [
        'text/markdown',
        'text/markdown, text/html, */*',
        'text/x-markdown',
        'TEXT/MARKDOWN',
      ]) {
        const response = await get(path, { headers: { accept } });
        const label = `${path} ${accept}`;
        assert.equal(response.status, 200, label);
        assert.match(response.headers.get('content-type') ?? '', /text\/markdown/, label);
        assert.match(response.headers.get('vary') ?? '', /\bAccept\b/i, label);
        assert.equal(response.headers.get('access-control-allow-origin'), '*', label);
        assert.equal(await response.text(), expected, label);
      }
    }
  });

  await t.test('Accept negotiation leaves every other route alone', async () => {
    const accept = 'text/markdown';
    for (const [path, status, type] of [
      ['/does-not-exist', 404, null],
      ['/llms.txt', 200, /text\/plain/],
      ['/sitemap.xml', 200, /xml/],
      ['/icon.png', 200, /image\/png/],
      [`/og/docs${livePath}/image.png`, 200, /image\/png/],
      [`/preview${livePath}/preview.json`, 200, /json/],
      [`${livePath}.md`, 200, /text\/markdown/],
    ] as const) {
      const response = await get(path, { headers: { accept } });
      assert.equal(response.status, status, path);
      if (type) assert.match(response.headers.get('content-type') ?? '', type, path);
      await response.text();
    }
  });

  await t.test('the home social card is an image when Accept prefers markdown', async () => {
    const image = meta(await head('/'), 'og:image');
    assert.ok(image, 'no og:image on /');
    const url = new URL(image);
    const response = await get(`${url.pathname}${url.search}`, {
      headers: { accept: 'text/markdown, */*' },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /image\/png/);
    await response.arrayBuffer();
  });

  await t.test('a redirect alias still redirects when Accept prefers markdown', async () => {
    const response = await get('/welcome/get-started', {
      headers: { accept: 'text/markdown' },
      redirect: 'manual',
    });
    await response.text();
    assert.equal(response.status, 308);
  });

  await t.test('both markdown URLs serve the same page as markdown', async () => {
    const bodies: string[] = [];
    for (const path of [`${livePath}.md`, liveMirror]) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type') ?? '', /text\/markdown/, path);
      const body = await response.text();
      assert.match(body.split('\n')[0], new RegExp(`\\(${livePath}\\)$`), path);
      bodies.push(body);
    }
    assert.equal(bodies[0], bodies[1]);
  });

  await t.test('the docs index has a direct markdown URL', async () => {
    const response = await get('/index.md');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/markdown/);
    await response.text();
  });

  await t.test('a query string does not change the page served', async () => {
    const response = await get(`${livePath}?v=v1`, { redirect: 'manual' });
    assert.equal(response.status, 200);
    await response.text();
  });

  await t.test('unknown docs slugs serve the visible 404 page', async () => {
    // The copy is checked with scripts stripped, because a 200 page carries it in its flight payload.
    for (const path of ['/does-not-exist', '/does/not/exist/deep', `${livePath}/v1`]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      const doc = documentOnly(await response.text());
      assert.match(doc, /Start somewhere else/, path);
      assert.doesNotMatch(doc, /__next_error__/, path);
    }
  });

  await t.test('unknown markdown URLs 404', async () => {
    for (const path of [
      '/does-not-exist.md',
      `${livePath}/v1.md`,
      `/llms.mdx/docs${livePath}/v1/content.md`,
      `/llms.mdx/docs${livePath}/not-content.md`,
      '/llms.mdx/docs/constructor/content.md',
      '/llms.mdx/docs/__proto__/content.md',
    ]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      await response.text();
    }
  });

  await t.test('a page has an open graph image and other image URLs 404', async () => {
    const image = await get(`/og/docs${livePath}/image.png`);
    assert.equal(image.status, 200);
    assert.match(image.headers.get('content-type') ?? '', /image\/png/);
    await image.arrayBuffer();
    for (const path of [
      `/og/docs${livePath}/other.png`,
      `/og/docs${livePath}/image.png/image.png`,
      '/og/docs/does-not-exist/image.png',
    ]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      await response.text();
    }
  });

  await t.test('unknown shallow and deep paths share the visible 404 response', async () => {
    const [root, docs] = await Promise.all([get('/does-not-exist'), get('/does/not/exist/deep')]);
    assert.equal(root.status, 404);
    assert.equal(docs.status, 404);
    assert.equal(await docs.text(), await root.text());
    for (const response of [root, docs]) {
      assert.match(response.headers.get('cache-control') ?? '', /no-store/);
    }
  });

  await t.test('discovery files are served', async () => {
    for (const path of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt']) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      await response.text();
    }
  });
});

/** Fenced blocks and inline code removed: a code sample may show a component's source on purpose. */
const prose = (markdown: string): string =>
  markdown
    .replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gm, '')
    .replace(/(`+)[^`\n][\s\S]*?\1/g, '');
/** Components `lib/llms-markdown.ts` turns into markdown; none may reach a mirror as a tag. */
const COMPONENT_TAG =
  /<(Var|Term|Callout|AEL|Card|Cards|SectionCards|Accordion|Accordions|Tab|Tabs|ImageZoom)\b/;

test('markdown mirrors carry no MDX comments', { skip: !baseUrl }, async (t) => {
  const noComments = (body: string, path: string): void => {
    assert.ok(body.length > 0, path);
    assert.equal(body.includes('{/*'), false, `${path} still serves an MDX comment`);
    const leak = prose(body).match(COMPONENT_TAG)?.[0];
    assert.equal(leak, undefined, `${path} still serves the component tag ${leak}`);
    assert.equal(prose(body).includes('{var:'), false, `${path} still serves a {var:} placeholder`);
  };

  await t.test('a page mirror is clean and still carries its prose', async () => {
    for (const path of ['/contribute.md', '/llms.mdx/docs/contribute/content.md']) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      const body = await response.text();
      noComments(body, path);
      assert.match(body, /Arbitrum documentation/, path);
    }
  });

  await t.test('a mirror with variables and glossary terms prints values and words', async () => {
    const path = '/arbitrum-essentials/reference/chain-params.md';
    const response = await get(path);
    assert.equal(response.status, 200, path);
    noComments(await response.text(), path);
  });

  await t.test('llms-full.txt is clean site-wide', async () => {
    const response = await get('/llms-full.txt');
    assert.equal(response.status, 200);
    const body = await response.text();
    noComments(body, '/llms-full.txt');
    assert.ok(body.length > 100_000);
  });
});

test('well-known MCP discovery card', { skip: !baseUrl }, async (t) => {
  const cardPath = '/.well-known/mcp/server-card.json';

  await t.test('serves the card as JSON', async () => {
    const response = await get(cardPath);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    const card: { transport: { type: string; endpoint: string } } = JSON.parse(
      await response.text(),
    );
    assert.equal(card.transport.type, 'streamable-http');
    assert.equal(card.transport.endpoint, 'https://mcp.inkeep.com/offchainlabs/mcp');
  });

  await t.test('a well-known path with no file behind it is a 404', async () => {
    const response = await get('/.well-known/nope.json');
    assert.equal(response.status, 404);
    await response.text();
  });

  await t.test('robots.txt does not disallow the well-known tree', async () => {
    const response = await get('/robots.txt');
    assert.equal(response.status, 200);
    assert.doesNotMatch(await response.text(), /Disallow:\s*\/\.well-known/i);
  });
});

test('home page metadata', { skip: !baseUrl }, async (t) => {
  await t.test('the root carries a title, description, canonical and social tags', async () => {
    const html = await head('/');
    assert.equal(title(html), 'Arbitrum documentation');
    assert.match(meta(html, 'description') ?? '', /^Arbitrum is the finance-native platform/);
    assert.match(tag(html, /<link rel="canonical" href="([^"]*)"/) ?? '', /^https?:\/\/[^/]+\/?$/);
    assert.equal(meta(html, 'og:type'), 'website');
    assert.equal(meta(html, 'og:title'), 'Arbitrum documentation');
    assert.equal(meta(html, 'og:description'), meta(html, 'description'));
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    assert.equal(meta(html, 'twitter:site'), '@arbitrum');
    assert.equal(meta(html, 'twitter:title'), 'Arbitrum documentation');
  });

  await t.test('the social card the root names is a real 1200x630 PNG', async () => {
    // Next serves `app/(home)/opengraph-image.tsx` from `/opengraph-image-<hash>`, so the URL is
    // read out of the document.
    const html = await head('/');
    const image = meta(html, 'og:image');
    assert.ok(image, 'no og:image on /');
    assert.equal(meta(html, 'twitter:image'), image);
    assert.equal(meta(html, 'og:image:width'), '1200');
    assert.equal(meta(html, 'og:image:height'), '630');

    const url = new URL(image);
    const response = await get(`${url.pathname}${url.search}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /image\/png/);
    assert.ok((await response.arrayBuffer()).byteLength > 1024);
  });
});

test('docs page open graph tags', { skip: !baseUrl }, async (t) => {
  await t.test(
    'a live page carries og:site_name, og:type, og:url and a modified time',
    async () => {
      const html = await head(livePath);
      assert.equal(meta(html, 'og:site_name'), appName);
      assert.equal(meta(html, 'og:type'), 'article');
      assert.equal(meta(html, 'og:url'), tag(html, /<link rel="canonical" href="([^"]*)"/));
      assertModifiedTimeMatchesBody(html, livePath);
      assert.equal(meta(html, 'og:title'), title(html));
      assert.ok(meta(html, 'og:image'), 'no og:image on a docs page');
    },
  );
});

test('the contribute guide links back into this repository', { skip: !baseUrl }, async (t) => {
  // Proves the `{var:docsRepositoryUrl}` placeholders expanded in the rendered page;
  // `scripts/lib/contribute-repo-links.test.ts` checks the source.
  // Placeholder profile in the community-contribution banner example.
  const allowed = new Set(['https://github.com/handle']);
  const html = documentOnly(await head('/contribute'));
  const hrefs = [...html.matchAll(/href="(https:\/\/github\.com\/[^"]*)"/g)].map((m) => m[1]);

  await t.test('every GitHub link belongs to the repository gitConfig names', () => {
    const own = hrefs.filter((url) => url === gitConfig.url || url.startsWith(`${gitConfig.url}/`));
    assert.ok(own.length > 0, 'the page rendered no link back into this repository');
    assert.deepEqual(
      hrefs.filter((url) => !own.includes(url) && !allowed.has(url)),
      [],
    );
  });

  await t.test('the "know more tools?" box offers this repository\'s issue tracker', async () => {
    const page = documentOnly(await head('/arbitrum-essentials/reference/web3-libraries-tools'));
    assert.ok(
      page.includes(`href="${gitConfig.url}/issues/new"`),
      "the know-more box does not link to this repository's issue tracker",
    );
    assert.ok(!page.includes('{var:'), 'a {var:…} placeholder reached the reader unexpanded');
  });

  await t.test('no placeholder survived into the rendered page', () => {
    assert.ok(!html.includes('{var:'), 'a {var:…} placeholder reached the reader unexpanded');
  });
});

test('legacy URLs', { skip: !baseUrl }, async (t) => {
  const location = async (path: string): Promise<[number, string | null]> => {
    const response = await get(path, { redirect: 'manual' });
    await response.text();
    return [response.status, response.headers.get('location')];
  };

  await t.test('unchanged master page routes and markdown mirrors answer directly', async () => {
    for (const path of [
      '/how-arbitrum-works/deep-dives/stf',
      '/how-arbitrum-works/deep-dives/stf.md',
      '/index.md',
    ]) {
      const [status, to] = await location(path);
      assert.equal(status, 200, path);
      assert.equal(to, null, path);
    }
  });

  await t.test('a genuinely moved page and its markdown mirror retain their 308', async () => {
    for (const suffix of ['', '.md']) {
      const path = `/run-a-node/run-batch-poster${suffix}`;
      const target = `/launch-arbitrum-chain/run-a-node/batch-poster${suffix}`;
      const [status, to] = await location(path);
      assert.equal(status, 308, path);
      assert.equal(new URL(to ?? '', baseUrl).pathname, target, path);
      const response = await get(target, { redirect: 'manual' });
      assert.equal(response.status, 200, target);
      assert.equal(response.headers.get('location'), null, target);
      await response.text();
    }
  });

  await t.test('a hashed Docusaurus PDF URL lands on the audit report', async () => {
    const [status, to] = await location(
      '/assets/files/2022_03_14_trail_of_bits_security_audit_nitro_1_of_2-d777111730bd602222978f7d98713d40.pdf',
    );
    assert.equal(status, 308);
    const target = new URL(to ?? '', baseUrl).pathname;
    assert.equal(target, '/audit-reports/2022_03_14_trail_of_bits_security_audit_nitro_1_of_2.pdf');
    const pdf = await get(target);
    assert.equal(pdf.status, 200);
    await pdf.arrayBuffer();
  });

  await t.test(
    'grouped aliases keep queries, HTML fragments and markdown destinations',
    async () => {
      for (const path of [
        '/how-arbitrum-works/deep-dives/parent-chain-pricing',
        '/how-arbitrum-works/reference/parent-chain-pricing',
      ]) {
        for (const suffix of ['', '.md']) {
          const [status, to] = await location(`${path}${suffix}?utm_source=legacy`);
          assert.equal(status, 307, path);
          const target = new URL(to ?? '', baseUrl);
          assert.equal(target.pathname, `/how-arbitrum-works/deep-dives/gas-and-fees${suffix}`);
          assert.equal(target.hash, suffix ? '' : '#parent-chain-gas-pricing');
          assert.equal(target.search, '?utm_source=legacy');
        }
      }
    },
  );
});

test('response headers', { skip: !baseUrl }, async (t) => {
  await t.test('the root sends the discovery Link header and no X-Powered-By', async () => {
    const response = await get('/');
    await response.text();
    assert.match(response.headers.get('link') ?? '', /<\/llms\.txt>; rel="service-doc"/);
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.ok(response.headers.get('content-security-policy-report-only'));
  });

  await t.test('the markdown surface is readable cross-origin', async () => {
    for (const path of ['/llms.txt', '/llms-full.txt', '/index.md', `${livePath}.md`, liveMirror]) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('access-control-allow-origin'), '*', path);
      await response.text();
    }
  });

  await t.test('a root-level .md URL answers with the CORS header too', async () => {
    // Served by the mirror rewrite, or redirected to the /docs twin: either way the first answer
    // must carry the header, or a cross-origin fetch fails before it can follow a redirect.
    const response = await get('/how-arbitrum-works/deep-dives/stf.md', { redirect: 'manual' });
    await response.text();
    assert.ok([200, 308].includes(response.status), String(response.status));
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
  });
});

test('the llms index and the mirror route', { skip: !baseUrl }, async (t) => {
  await t.test('the index and a mirror declare charset=utf-8', async () => {
    for (const path of ['/llms.txt', `${livePath}.md`]) {
      const response = await get(path);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type') ?? '', /charset=utf-8/i, path);
      await response.text();
    }
  });

  await t.test('llms.txt has master title and summary and links each mirror once', async () => {
    const body = await (await get('/llms.txt')).text();
    assert.match(body, /^# Arbitrum Documentation\n\n> Official documentation/);
    const links = [...body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);
    assert.ok(links.length > 100);
    assert.deepEqual(
      links.filter((l) => !l.endsWith('.md')),
      [],
    );
    assert.equal(new Set(links).size, links.length);
  });

  await t.test('the mirror route 404s for paths it did not prerender', async () => {
    for (const path of ['/llms.mdx/docs/zz-junk/content.md', `/llms.mdx${livePath}/other.md`]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      await response.text();
    }
  });
});

test('the link-preview route', { skip: !baseUrl }, async (t) => {
  await t.test('a page preview is JSON with its title and sections', async () => {
    const response = await get(`/preview${livePath}/preview.json`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    const body = (await response.json()) as {
      title: string;
      sections: Record<string, { heading: string }>;
    };
    assert.equal(body.title, 'Prepare to run a node');
    assert.equal(body.sections.prerequisites?.heading, 'Prerequisites');
  });

  await t.test('the preview route 404s for paths it did not prerender', async () => {
    for (const path of ['/preview/zz-junk/preview.json', `/preview${livePath}/other.json`]) {
      const response = await get(path);
      assert.equal(response.status, 404, path);
      await response.text();
    }
  });
});

test('page weight', { skip: !baseUrl }, async (t) => {
  await t.test('a plain docs page links exactly three stylesheets', async () => {
    // INTERNALS.md#page-weight-and-what-loads-late: a plain `.css` import in a component that
    // `components/mdx.tsx` reaches adds a render-blocking stylesheet to every docs page.
    for (const path of ['/stylus', livePath]) {
      const html = documentOnly(await head(path));
      const sheets = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map((m) => m[0]);
      assert.equal(
        sheets.length,
        3,
        `${path} links ${sheets.length} stylesheets:\n${sheets.join('\n')}`,
      );
    }
  });
});
