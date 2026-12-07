import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { splitInlineCode, stripInlineCode } from '../../lib/inline-code.ts';

describe('splitInlineCode', () => {
  it('splits code spans from the surrounding text', () => {
    assert.deepEqual(splitInlineCode('Estimate gas with `eth_estimateGas`, `NodeInterface`.'), [
      { code: false, text: 'Estimate gas with ' },
      { code: true, text: 'eth_estimateGas' },
      { code: false, text: ', ' },
      { code: true, text: 'NodeInterface' },
      { code: false, text: '.' },
    ]);
  });

  it('returns one text segment when there is no code span', () => {
    assert.deepEqual(splitInlineCode('Plain text.'), [{ code: false, text: 'Plain text.' }]);
  });

  it('leaves an unpaired backtick or an empty pair as typed', () => {
    assert.deepEqual(splitInlineCode('a ` b'), [{ code: false, text: 'a ` b' }]);
    assert.deepEqual(splitInlineCode('a `` b'), [{ code: false, text: 'a `` b' }]);
  });
});

describe('stripInlineCode', () => {
  it('drops the backticks of each code span', () => {
    assert.equal(stripInlineCode('Use `eth_estimateGas` and `a`.'), 'Use eth_estimateGas and a.');
  });

  it('keeps an unpaired backtick', () => {
    assert.equal(stripInlineCode('a ` b'), 'a ` b');
  });
});
