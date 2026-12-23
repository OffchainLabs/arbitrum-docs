/**
 * The curl, TypeScript and Rust tabs take their URL from `request-urls.json`, keyed by the
 * JSON-RPC method. A method with no entry must fail the build, not ship a wrong URL.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  castRpcCommand,
  requestUrl,
  typescriptSample,
  urlExpression,
} from '../lib/json-rpc-request-url.ts';

const URLS = {
  arb_getRawBlockMetadata: 'https://arb1.arbitrum.io/rpc',
  arb_write: '$NITRO_RPC_URL',
};

test('returns the URL of the method in the request body', () => {
  assert.equal(
    requestUrl(URLS, { method: 'arb_getRawBlockMetadata' }),
    URLS.arb_getRawBlockMetadata,
  );
  assert.equal(requestUrl(URLS, { method: 'arb_write' }), '$NITRO_RPC_URL');
});

test('throws for a method with no entry', () => {
  assert.throws(() => requestUrl(URLS, { method: 'arb_unknown' }), /arb_unknown/);
});

test('throws for a body with no method', () => {
  assert.throws(() => requestUrl(URLS, {}), /no request URL/);
  assert.throws(() => requestUrl(URLS, undefined), /no request URL/);
});

test('quotes a literal URL in TypeScript, Rust, Python and Go', () => {
  const url = 'https://arb1.arbitrum.io/rpc';
  assert.equal(urlExpression(url, 'typescript'), "'https://arb1.arbitrum.io/rpc'");
  assert.equal(urlExpression(url, 'rust'), '"https://arb1.arbitrum.io/rpc"');
  assert.equal(urlExpression(url, 'python'), '"https://arb1.arbitrum.io/rpc"');
  assert.equal(urlExpression(url, 'go'), '"https://arb1.arbitrum.io/rpc"');
});

test('reads a $NAME placeholder from the environment in each language', () => {
  assert.equal(urlExpression('$NITRO_RPC_URL', 'typescript'), 'process.env.NITRO_RPC_URL!');
  assert.equal(urlExpression('$DA_SERVER_URL', 'rust'), 'std::env::var("DA_SERVER_URL")?');
  assert.equal(urlExpression('$NITRO_RPC_URL', 'python'), 'os.environ["NITRO_RPC_URL"]');
  assert.equal(urlExpression('$DA_SERVER_URL', 'go'), 'os.Getenv("DA_SERVER_URL")');
});

test('throws for a placeholder that is not a plain $NAME', () => {
  assert.throws(() => urlExpression('$nitro-url', 'typescript'), /\$nitro-url/);
  assert.throws(() => urlExpression('${NITRO_RPC_URL}', 'rust'), /NITRO_RPC_URL/);
});

test('builds a cast rpc command with the params as one raw JSON array', () => {
  assert.equal(
    castRpcCommand('https://arb1.arbitrum.io/rpc', {
      method: 'arb_getRawBlockMetadata',
      params: ['latest', 'latest'],
    }),
    'cast rpc arb_getRawBlockMetadata --raw \'["latest","latest"]\' \\\n' +
      '  --rpc-url https://arb1.arbitrum.io/rpc',
  );
});

test('keeps a $NAME placeholder as the cast rpc URL', () => {
  const command = castRpcCommand('$NITRO_RPC_URL', { method: 'arb_write', params: [] });
  assert.match(command, /--rpc-url \$NITRO_RPC_URL$/);
});

test('writes object params of a cast rpc command as JSON', () => {
  const command = castRpcCommand('$NITRO_RPC_URL', {
    method: 'eth_sendRawTransactionConditional',
    params: ['0x01', { timestampMax: 5 }],
  });
  assert.match(command, /--raw '\["0x01",\{"timestampMax":5\}\]' /);
});

test('sends an empty array when the cast rpc request has no params', () => {
  assert.match(castRpcCommand('$DA_SERVER_URL', { method: 'das_healthCheck' }), /--raw '\[\]' /);
});

test('throws for a cast rpc body with no method', () => {
  assert.throws(() => castRpcCommand('$NITRO_RPC_URL', {}), /no method/);
});

test('request-urls.json matches x-arbitrum-request-url in the OpenAPI document', () => {
  const doc = JSON.parse(readFileSync('content/openapi/arbitrum-json-rpc.json', 'utf8'));
  const expected = Object.fromEntries(
    Object.values<{ post: { 'operationId': string; 'x-arbitrum-request-url': string } }>(
      doc.paths,
    ).map(({ post }) => [post.operationId, post['x-arbitrum-request-url']]),
  );
  const actual = JSON.parse(
    readFileSync('components/widgets/OpenAPIPage/request-urls.json', 'utf8'),
  );
  assert.deepEqual(actual, expected, 'stale map: run node scripts/generate-openapi-spike.ts');
});

const EXEC = { jsonrpc: '2.0', id: 1, method: 'validation_closeExec', params: [1] };

test('the TypeScript sample of a method with no integers uses JSON.parse', () => {
  assert.equal(
    typescriptSample('$VALIDATION_SERVER_URL', EXEC, false),
    [
      'const response = await fetch(process.env.VALIDATION_SERVER_URL!, {',
      "  method: 'POST',",
      "  headers: { 'Content-Type': 'application/json' },",
      `  body: JSON.stringify(${JSON.stringify(EXEC, null, 2).replaceAll('\n', '\n  ')}),`,
      '});',
      '',
      '// JSON-RPC returns HTTP 200 for errors too: check `error` before `result`.',
      'const { result, error } = await response.json();',
      'if (error) throw new Error(`${error.code}: ${error.message}`);',
      'console.log(result);',
    ].join('\n'),
  );
});

test('the TypeScript sample of a method with integers keeps uint64 digits', () => {
  const sample = typescriptSample('$VALIDATION_SERVER_URL', EXEC, true);
  assert.match(
    sample,
    /^\/\/ npm install lossless-json\nimport \{ parse, parseNumberAndBigInt, stringify \}/,
  );
  assert.match(sample, /body: stringify\(\{/);
  assert.match(sample, /parse\(await response\.text\(\), null, parseNumberAndBigInt\)/);
  assert.match(sample, /9007199254740993n/);
  assert.doesNotMatch(sample, /JSON\.(parse|stringify)\(|response\.json\(\)/);
});
