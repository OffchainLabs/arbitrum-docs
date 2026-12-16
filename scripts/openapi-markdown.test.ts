/**
 * The `.md` mirror of a JSON-RPC page is plain text, so a `$ref` in it points nowhere. It lists
 * the result fields and the Go definition, without the JSON-RPC envelope.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { openapiPageMarkdown } from '../lib/openapi.ts';

const SCHEMA = './content/openapi/arbitrum-json-rpc.json';

test('arb_getRawBlockMetadata markdown documents the nested result fields', async () => {
  const md = await openapiPageMarkdown(SCHEMA, 'arb_getRawBlockMetadata');
  const { nitroVersionTag } = JSON.parse(readFileSync('content/vars.json', 'utf8'));
  assert.match(md, /\| `\[\]\.blockNumber` \| number \| yes \|/);
  assert.match(md, /\| `result` \| NumberAndBlockMetadata\[\] \\\| null \| yes \|/);
  // The line number moves with each Nitro release, so any number passes.
  const header = `\`\`\`go\n// nitro ${nitroVersionTag} execution/gethexec/api.go:`;
  const at = md.indexOf(header);
  assert.ok(at >= 0, `no Go definition header for nitro ${nitroVersionTag}`);
  assert.match(md.slice(at + header.length), /^\d+\nfunc \(a \*ArbAPI\) GetRawBlockMetadata\(/);
  assert.doesNotMatch(md, /\$ref|#\/components\//);
});

test('the curl example targets the URL of the method, not the first server', async () => {
  const arb1 = await openapiPageMarkdown(SCHEMA, 'arb_getRawBlockMetadata');
  assert.match(arb1, /curl -X POST https:\/\/arb1\.arbitrum\.io\/rpc \\/);
  const node = await openapiPageMarkdown(SCHEMA, 'eth_sendRawTransactionSync');
  assert.match(node, /curl -X POST \$NITRO_RPC_URL \\/);
  const da = await openapiPageMarkdown(SCHEMA, 'daprovider_store');
  assert.match(da, /curl -X POST \$DA_SERVER_URL \\/);
});

test('the cast example sends the same params to the URL of the method', async () => {
  const arb1 = await openapiPageMarkdown(SCHEMA, 'arb_getRawBlockMetadata');
  assert.ok(
    arb1.includes(
      'cast rpc arb_getRawBlockMetadata --raw \'["latest","latest"]\' \\\n' +
        '  --rpc-url https://arb1.arbitrum.io/rpc',
    ),
  );
  const da = await openapiPageMarkdown(SCHEMA, 'daprovider_store');
  assert.match(da, /cast rpc daprovider_store --raw '.*' \\\n {2}--rpc-url \$DA_SERVER_URL/);
});

test('the errors table lists the codes and messages of the method', async () => {
  const md = await openapiPageMarkdown(SCHEMA, 'eth_sendRawTransactionConditional');
  assert.match(md, /## Errors\n\n\| Code \| Message \| When \|/);
  assert.match(md, /\| -32003 \| `TimestampMax condition not met` \| A condition in `options`/);
  assert.match(
    md,
    /\| -32000 \| `only replay-protected \(EIP-155\) transactions allowed over RPC` \|/,
  );
});

test('the parameters table marks required positions and states a default', async () => {
  const md = await openapiPageMarkdown(SCHEMA, 'eth_sendRawTransactionSync');
  assert.match(md, /\| 0 \| `input` \| Bytes \| yes \|/);
  assert.match(md, /\| 1 \| `timeoutMs` \| Integer \| no \| .* Defaults to `20000`\. \|/);
});

test('an object param gets a table of its fields', async () => {
  const conditional = await openapiPageMarkdown(SCHEMA, 'eth_sendRawTransactionConditional');
  assert.match(
    conditional,
    /### `options` fields\n\n\| Name \| Type \| Required \| Description \|/,
  );
  assert.match(
    conditional,
    /\| `knownAccounts` \| Record<string, string \\\| Record<string, string>> \| no \| Map from/,
  );
  const validate = await openapiPageMarkdown(SCHEMA, 'validation_validate');
  assert.match(validate, /\| `PreimagesB64` \| Record<string, Record<string, string>> \| no \|/);
  assert.match(validate, /\| `StartState\.BlockHash` \| Hash \| yes \|/);
  assert.match(validate, /\| `BatchInfo\[\]\.Number` \| Integer \| yes \|/);
});
