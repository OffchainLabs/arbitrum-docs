/**
 * `sectionCards` computes the generated cards of a section landing page from the sidebar tree, for
 * both `<SectionCards>` on the page and its link list in the markdown mirrors.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  type TreeNode,
  cardLine,
  expandSectionCards,
  sectionCards,
  sectionCardsMarker,
} from '../../lib/section-cards.ts';

const page = (url: string, file = `${url.slice(1)}.mdx`): TreeNode => ({
  type: 'page',
  name: `sidebar ${url}`,
  url,
  $ref: file,
});

const TREE: TreeNode[] = [
  {
    type: 'folder',
    name: 'Operate',
    index: page('/operate', 'operate/index.mdx'),
    children: [
      page('/operate/monitoring'),
      { type: 'separator', name: 'Guides' },
      {
        type: 'folder',
        name: 'Upgrades',
        index: page('/operate/upgrades', 'operate/upgrades/index.mdx'),
        children: [page('/operate/upgrades/arbos')],
      },
      {
        type: 'folder',
        name: 'Deposit',
        children: [
          { type: 'folder', name: 'Nested', children: [page('/operate/deposit/nested/eth')] },
          page('/operate/deposit/tokens'),
        ],
      },
      page('/elsewhere/key-rotation'),
      { type: 'page', name: 'Whitepaper', url: 'https://example.com/paper' },
    ],
  },
  {
    type: 'folder',
    name: 'Listed index',
    children: [
      page('/listed', 'listed/index.mdx'),
      page('/listed/a'),
      {
        type: 'folder',
        name: 'Nitro',
        children: [page('/listed/nitro', 'listed/nitro/index.mdx'), page('/listed/nitro/build')],
      },
    ],
  },
];

const INFO: Record<string, { title: string; description?: string }> = {
  '/operate/monitoring': { title: 'Monitor a chain', description: 'What to watch.' },
  '/operate/upgrades': { title: 'Upgrade a chain', description: 'Every upgrade path.' },
  '/elsewhere/key-rotation': { title: 'Rotate keys' },
  '/listed/a': { title: 'Page A', description: 'First.' },
  '/listed/nitro': { title: 'Nitro guides', description: 'Build and tune.' },
};
const info = (url: string) => INFO[url];

test('one card per sidebar child, in sidebar order, from the frontmatter', () => {
  assert.deepEqual(sectionCards(TREE, '/operate', info), [
    { title: 'Monitor a chain', description: 'What to watch.', href: '/operate/monitoring' },
    { title: 'Upgrade a chain', description: 'Every upgrade path.', href: '/operate/upgrades' },
    { title: 'Deposit', description: undefined, href: '/operate/deposit/nested/eth' },
    { title: 'Rotate keys', description: undefined, href: '/elsewhere/key-rotation' },
    { title: 'Whitepaper', description: undefined, href: 'https://example.com/paper' },
  ]);
});

test('the index page gets no card, also when meta.json lists it as a child', () => {
  const hrefs = sectionCards(TREE, '/listed', info).map((card) => card.href);
  assert.deepEqual(hrefs, ['/listed/a', '/listed/nitro']);
});

test('a separator gets no card', () => {
  const titles = sectionCards(TREE, '/operate', info).map((card) => card.title);
  assert.equal(titles.includes('Guides'), false);
});

test('a folder with an index page takes the title, description and href of that page', () => {
  assert.deepEqual(sectionCards(TREE, '/operate', info)[1], {
    title: 'Upgrade a chain',
    description: 'Every upgrade path.',
    href: '/operate/upgrades',
  });
  assert.deepEqual(sectionCards(TREE, '/listed', info)[1], {
    title: 'Nitro guides',
    description: 'Build and tune.',
    href: '/listed/nitro',
  });
});

test('a folder with no index page takes its sidebar name and its first page', () => {
  assert.deepEqual(sectionCards(TREE, '/operate', info)[2], {
    title: 'Deposit',
    description: undefined,
    href: '/operate/deposit/nested/eth',
  });
});

test('a hand-written href drops the generated card with that href', () => {
  const hrefs = sectionCards(TREE, '/operate', info, [
    '/operate/upgrades',
    '/outside/the-section',
  ]).map((card) => card.href);
  assert.deepEqual(hrefs, [
    '/operate/monitoring',
    '/operate/deposit/nested/eth',
    '/elsewhere/key-rotation',
    'https://example.com/paper',
  ]);
});

test('a nested section is found by its own index page', () => {
  const hrefs = sectionCards(TREE, '/operate/upgrades', info).map((card) => card.href);
  assert.deepEqual(hrefs, ['/operate/upgrades/arbos']);
});

test('a page that is not a section index fails with the page named', () => {
  assert.throws(() => sectionCards(TREE, '/operate/monitoring', info), /\/operate\/monitoring/);
});

test('cardLine prints a link, its description, or a bold title without a link', () => {
  assert.equal(cardLine({ title: 'A', href: '/a', description: 'First.' }), '[A](/a): First.');
  assert.equal(cardLine({ title: 'A', href: '/a' }), '[A](/a)');
  assert.equal(cardLine({ title: 'A' }), '**A**');
});

test('expandSectionCards puts the generated list where the marker is', () => {
  const marker = sectionCardsMarker(['/outside']);
  const markdown = `Intro.\n\n${marker}\n* [Outside](/outside)\n\nEnd.\n`;
  const seen: string[][] = [];
  const out = expandSectionCards(markdown, (authored) => {
    seen.push(authored);
    return [
      { title: 'A', description: 'First.', href: '/a' },
      { title: 'B', href: '/b' },
    ];
  });
  assert.deepEqual(seen, [['/outside']]);
  assert.equal(out, 'Intro.\n\n* [A](/a): First.\n* [B](/b)\n* [Outside](/outside)\n\nEnd.\n');
});

test('expandSectionCards removes the marker when no card is generated', () => {
  const markdown = `${sectionCardsMarker(['/a'])}\n* [A](/a)\n`;
  assert.equal(
    expandSectionCards(markdown, () => []),
    '* [A](/a)\n',
  );
  assert.equal(
    expandSectionCards('No marker.\n', () => [{ title: 'A', href: '/a' }]),
    'No marker.\n',
  );
});
