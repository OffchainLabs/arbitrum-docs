/**
 * The "Go definition" panel copies declarations from the Nitro source. Extraction must return the
 * exact text, and fail when a declaration is missing.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  goExportedMethods,
  goMethodSignature,
  goStructType,
  inventoryFailureMessage,
  lineOf,
  methodInventoryChanges,
} from '../lib/go-definitions.ts';

const SOURCE = `package gethexec

type TimeoutQueue struct {
\tBlockNumber uint64        \`json:"blockNumber"\`
\tTickets     []common.Hash \`json:"tickets"\`
}

func (api *ArbDebugAPI) TimeoutQueue(ctx context.Context, blockNum rpc.BlockNumber) (TimeoutQueue, error) {
\treturn TimeoutQueue{}, nil
}

func (s *RPCServer) Store(ctx context.Context, message hexutil.Bytes) error {
\treturn nil
}
`;

test('returns the method signature without its body', () => {
  assert.equal(
    goMethodSignature(SOURCE, 'ArbDebugAPI', 'TimeoutQueue'),
    'func (api *ArbDebugAPI) TimeoutQueue(ctx context.Context, blockNum rpc.BlockNumber) (TimeoutQueue, error)',
  );
});

test('matches the receiver, not only the method name', () => {
  assert.throws(() => goMethodSignature(SOURCE, 'WriterServer', 'Store'), /WriterServer\.Store/);
  assert.match(goMethodSignature(SOURCE, 'RPCServer', 'Store'), /^func \(s \*RPCServer\) Store\(/);
});

test('returns a signature whose parameters gofmt put one per line', () => {
  const source = `func (s *ReaderServer) RecoverPayload(
\tctx context.Context,
\tbatchNum hexutil.Uint64,
) (*daprovider.PayloadResult, error) {
\treturn nil, nil
}
`;
  assert.equal(
    goMethodSignature(source, 'ReaderServer', 'RecoverPayload'),
    source.slice(0, source.indexOf(' {\n\treturn')),
  );
});

test('returns the whole struct declaration', () => {
  assert.equal(
    goStructType(SOURCE, 'TimeoutQueue'),
    'type TimeoutQueue struct {\n\tBlockNumber uint64        `json:"blockNumber"`\n\tTickets     []common.Hash `json:"tickets"`\n}',
  );
});

test('throws for a missing struct', () => {
  assert.throws(() => goStructType(SOURCE, 'PricingModelHistory'), /PricingModelHistory/);
});

test('finds the line of a declaration', () => {
  assert.equal(lineOf(SOURCE, 'func (api *ArbDebugAPI) TimeoutQueue('), 8);
  assert.throws(() => lineOf(SOURCE, 'func Missing('), /func Missing/);
});

test('lists the exported methods of one receiver only', () => {
  const source = `${SOURCE}
func (s *RPCServer) HealthCheck(ctx context.Context) error {
\treturn nil
}

func (s *RPCServer) internal() {}
`;
  assert.deepEqual(goExportedMethods(source, 'RPCServer'), [
    { name: 'Store', line: lineOf(source, 'RPCServer) Store(') },
    { name: 'HealthCheck', line: lineOf(source, 'RPCServer) HealthCheck(') },
  ]);
  assert.deepEqual(goExportedMethods(source, 'WriterServer'), []);
});

const NEW_THING = {
  file: 'daprovider/anytrust/rpc_server.go',
  line: 88,
  url: 'https://example.test/L88',
};

test('reports added and removed methods with their source', () => {
  const found = new Map([
    ['das_store', NEW_THING],
    ['das_healthCheck', NEW_THING],
    ['das_newThing', NEW_THING],
  ]);
  const changes = methodInventoryChanges(
    found,
    new Set(['das_healthCheck', 'das_gone']),
    new Set(['das_store', 'das_old']),
  );
  assert.deepEqual(changes.added, [{ id: 'das_newThing', ...NEW_THING }]);
  assert.deepEqual(changes.removed, [
    { id: 'das_gone', published: true },
    { id: 'das_old', published: false },
  ]);
});

test('reports nothing when every method is documented or left out on purpose', () => {
  const found = new Map([
    ['das_store', NEW_THING],
    ['das_healthCheck', NEW_THING],
  ]);
  assert.deepEqual(
    methodInventoryChanges(found, new Set(['das_healthCheck']), new Set(['das_store'])),
    { added: [], removed: [] },
  );
});

const count = (text: string, part: string) => text.split(part).length - 1;

test('the failure message lists added methods with links and their steps', () => {
  const message = inventoryFailureMessage(
    { added: [{ id: 'das_newThing', ...NEW_THING }], removed: [] },
    'v9.9.9',
  );
  assert.ok(
    message.includes(
      '`das_newThing`: [daprovider/anytrust/rpc_server.go:88](https://example.test/L88)',
    ),
  );
  for (const part of [
    'Added in Nitro v9.9.9 (1)',
    'content/openapi/arbitrum-json-rpc.json',
    'UNDOCUMENTED',
    'Run the **Nitro bump** workflow again with version `v9.9.9`',
  ]) {
    assert.ok(message.includes(part), part);
  }
  assert.ok(!message.includes('Removed in'));
  assert.ok(!message.includes('For a removed method'));
});

test('the failure message tells a published page from an undocumented entry', () => {
  const message = inventoryFailureMessage(
    {
      added: [],
      removed: [
        { id: 'das_gone', published: true },
        { id: 'das_old', published: false },
      ],
    },
    'v9.9.9',
  );
  for (const part of [
    '`das_gone`: it has a page in the reference',
    '`das_old`: it was listed as not documented',
    'Removed in Nitro v9.9.9 (2)',
    'pnpm check-links',
  ]) {
    assert.ok(message.includes(part), part);
  }
  assert.ok(!message.includes('Added in'));
});

test('the failure message covers both kinds once', () => {
  const message = inventoryFailureMessage(
    {
      added: [{ id: 'das_newThing', ...NEW_THING }],
      removed: [{ id: 'das_gone', published: true }],
    },
    'v9.9.9',
  );
  assert.equal(count(message, '### What to do'), 1);
  assert.equal(count(message, '### Finish the bump'), 1);
  const generate = message.indexOf('Run `node scripts/generate-openapi-spike.ts`');
  assert.ok(generate > -1, 'the pages and meta.json must be regenerated before the merge');
  assert.ok(generate < message.indexOf('Merge those changes into `master`'));
  assert.ok(message.includes('For an added method that needs a page'));
  assert.ok(message.includes('For a removed method'));
});

test('the failure message deletes the page of a published method only', () => {
  const published = inventoryFailureMessage(
    { added: [], removed: [{ id: 'das_gone', published: true }] },
    'v9.9.9',
  );
  assert.ok(published.includes('`content/docs/json-rpc-spike/das_gone.mdx`'));
  assert.ok(published.includes('`redirects.config.ts`'));
  const unpublished = inventoryFailureMessage(
    { added: [], removed: [{ id: 'das_old', published: false }] },
    'v9.9.9',
  );
  assert.ok(!unpublished.includes('.mdx'));
  assert.ok(!unpublished.includes('redirects.config.ts'));
});

test('the local test needs a token and leaves no generated change behind', () => {
  const message = inventoryFailureMessage(
    { added: [{ id: 'das_newThing', ...NEW_THING }], removed: [] },
    'v9.9.9',
  );
  assert.ok(message.includes('GITHUB_TOKEN=$(gh auth token) pnpm nitro:check-release --to v9.9.9'));
  assert.ok(message.includes('git restore .'));
  assert.ok(!message.includes('Commit only your edits'));
});

test('every method in the OpenAPI document has a Go definition at the pinned release', () => {
  const vars = JSON.parse(readFileSync('content/vars.json', 'utf8'));
  const nitro = `nitro ${vars.nitroVersionTag}`;
  const geth = `go-ethereum ${vars.goEthereumCommit.slice(0, 7)}`;
  const doc = JSON.parse(readFileSync('content/openapi/arbitrum-json-rpc.json', 'utf8'));
  const stale = 'stale: run pnpm json-rpc:generate';
  for (const { post } of Object.values<{ post: Record<string, unknown> }>(doc.paths)) {
    const id = String(post.operationId);
    assert.equal(typeof post['x-arbitrum-go'], 'string', `${id} has no x-arbitrum-go`);
    const go = post['x-arbitrum-go'] as string;
    for (const [, version] of go.matchAll(/^\/\/ (\S+ \S+) \S+:\d+$/gm)) {
      assert.ok(version === nitro || version === geth, `${id}: ${version} is ${stale}`);
    }
    // The source link names the same declaration as the first header of the Go definition.
    const docs = post.externalDocs as { description: string; url: string };
    const header = `// ${docs.description.replaceAll('`', '')}\nfunc (`;
    assert.ok(go.startsWith(header), `${id}: externalDocs is ${stale}`);
    const rev = `/blob/(${vars.nitroVersionTag}|${vars.goEthereumCommit})/`;
    assert.match(docs.url, new RegExp(rev), `${id}: externalDocs is ${stale}`);
  }
});
