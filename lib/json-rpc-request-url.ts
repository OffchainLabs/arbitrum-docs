/**
 * The URL that the request samples target, looked up by the JSON-RPC `method` in the request body.
 * fumadocs-openapi passes a code generator only the encoded request, not the operation, so the
 * operation's `x-arbitrum-request-url` reaches it through the generated `request-urls.json`.
 */
export function requestUrl(urls: Record<string, string>, body: unknown): string {
  const method = (body as { method?: unknown } | undefined)?.method;
  const url = typeof method === 'string' ? urls[method] : undefined;
  if (url === undefined) {
    throw new Error(
      `JSON-RPC method ${String(method)} has no request URL in request-urls.json. ` +
        'Run node scripts/generate-openapi-spike.ts.',
    );
  }
  return url;
}

/**
 * The request as a Foundry `cast rpc` command. `--raw` takes the params as one JSON array, the
 * same value the curl sample sends, so one form covers string, number and object params.
 */
export function castRpcCommand(url: string, body: unknown): string {
  const { method, params } = (body ?? {}) as { method?: unknown; params?: unknown };
  if (typeof method !== 'string') {
    throw new Error('A cast rpc sample needs a JSON-RPC request body, and this one has no method.');
  }
  return [`cast rpc ${method} --raw '${JSON.stringify(params ?? [])}'`, `  --rpc-url ${url}`].join(
    ' \\\n',
  );
}

const ENV = {
  typescript: (name: string) => `process.env.${name}!`,
  rust: (name: string) => `std::env::var("${name}")?`,
  python: (name: string) => `os.environ["${name}"]`,
  go: (name: string) => `os.Getenv("${name}")`,
};

/**
 * The request URL as an expression in a code sample. A `$NAME` placeholder expands in the curl
 * tab's shell, but not inside a string, so the other tabs read it from the environment.
 */
export function urlExpression(url: string, lang: keyof typeof ENV): string {
  if (!url.startsWith('$')) return lang === 'typescript' ? `'${url}'` : `"${url}"`;
  const name = /^\$([A-Z][A-Z0-9_]*)$/.exec(url)?.[1];
  if (name === undefined) {
    throw new Error(`Request URL ${url} is neither a URL nor a $NAME placeholder.`);
  }
  return ENV[lang](name);
}

/** The request body as JSON, each line after the first indented by `spaces`. */
export function indentBody(body: unknown, spaces: number): string {
  return JSON.stringify(body, null, 2).replaceAll('\n', `\n${' '.repeat(spaces)}`);
}

/**
 * The TypeScript sample. `integers` marks a method whose params or result hold a uint64 sent as a
 * JSON number: `JSON.parse` rounds one above `Number.MAX_SAFE_INTEGER`, so that sample parses and
 * writes the body with lossless-json, every integer as a bigint.
 */
export function typescriptSample(url: string, body: unknown, integers: boolean): string {
  const fetchCall = (serialize: string) => [
    `const response = await fetch(${urlExpression(url, 'typescript')}, {`,
    `  method: 'POST',`,
    `  headers: { 'Content-Type': 'application/json' },`,
    `  body: ${serialize}(${indentBody(body, 2)}),`,
    `});`,
    ``,
    `// JSON-RPC returns HTTP 200 for errors too: check \`error\` before \`result\`.`,
  ];
  const report = [
    `if (error) throw new Error(\`\${error.code}: \${error.message}\`);`,
    `console.log(result);`,
  ];
  if (!integers) {
    return [
      ...fetchCall('JSON.stringify'),
      `const { result, error } = await response.json();`,
      ...report,
    ].join('\n');
  }
  return [
    `// npm install lossless-json`,
    `import { parse, parseNumberAndBigInt, stringify } from 'lossless-json';`,
    ``,
    `// This method sends integers as uint64 JSON numbers. JSON.parse rounds those above`,
    `// Number.MAX_SAFE_INTEGER, so write such a value as a bigint, such as 9007199254740993n.`,
    ...fetchCall('stringify'),
    `// parseNumberAndBigInt returns every integer as a bigint, so no digit is lost.`,
    `const { result, error } = parse(await response.text(), null, parseNumberAndBigInt) as {`,
    `  result?: unknown;`,
    `  error?: { code: bigint; message: string };`,
    `};`,
    ...report,
  ].join('\n');
}
