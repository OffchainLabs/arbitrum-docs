// Copies each JSON-RPC method's Go signature, and the structs of its params and result, from the
// Nitro source at the release pinned in content/vars.json into `x-arbitrum-go`, and points its
// `externalDocs` at the method's line, in content/openapi/arbitrum-json-rpc.json. Run through
//   pnpm json-rpc:generate                       # clones the pinned tag
//   pnpm json-rpc:generate --nitro ~/OCL/nitro   # reads an existing clone (or NITRO_REPO_PATH)
// which then runs scripts/generate-openapi-spike.ts. Reads tagged blobs with `git show`, so the
// checkout's branch does not matter.
//
// Fails before writing when a receiver the reference documents has a method that is neither in
// METHODS nor in UNDOCUMENTED, or when an entry of either is gone from Nitro. A Nitro bump runs
// this, so a new or removed method stops the bump until someone decides about the reference.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import {
  type FoundMethod,
  goExportedMethods,
  goMethodSignature,
  goStructType,
  inventoryFailureMessage,
  lineOf,
  methodInventoryChanges,
} from '../lib/go-definitions.ts';
import { appendStepSummary } from './lib/generated-partial.ts';

const SPEC = './content/openapi/arbitrum-json-rpc.json';
const NITRO_URL = 'https://github.com/OffchainLabs/nitro.git';
/** What scripts/generate-openapi-spike.ts writes. */
const GENERATED = [
  './content/docs/json-rpc-spike',
  './components/widgets/OpenAPIPage/request-urls.json',
  './components/widgets/OpenAPIPage/json-rpc-types.json',
];
const vars = JSON.parse(readFileSync('./content/vars.json', 'utf8'));

function pin(key: string): string {
  const value: unknown = vars[key];
  if (typeof value !== 'string') throw new Error(`content/vars.json needs a string ${key}`);
  return value;
}

const NITRO_TAG = pin('nitroVersionTag');
const GETH_COMMIT = pin('goEthereumCommit');

type Repo = 'nitro' | 'geth';
type Decl = { repo: Repo; file: string };
type Method = Decl & { receiver: string; name: string; structs?: (Decl & { name: string })[] };

const API = { repo: 'nitro', file: 'execution/gethexec/api.go' } as const;
const PROVIDER = { repo: 'nitro', file: 'daprovider/server/provider_server.go' } as const;
const ANYTRUST = { repo: 'nitro', file: 'daprovider/anytrust/rpc_server.go' } as const;
const DA_CERT = {
  repo: 'nitro',
  file: 'daprovider/server_api/types.go',
  name: 'StoreResult',
} as const;
const STREAM = {
  repo: 'nitro',
  file: 'daprovider/data_streaming/receiver.go',
  name: 'StartStreamingResult',
} as const;
const TXOPTIONS = { repo: 'geth', file: 'arbitrum_types/txoptions.go' } as const;
const SERVER_API = { repo: 'nitro', file: 'daprovider/server_api/types.go' } as const;
const DA_READER = { repo: 'nitro', file: 'daprovider/reader.go' } as const;
const VERSION_ALERTER = { repo: 'nitro', file: 'arbnode/nitro-version-alerter/server.go' } as const;
const VALIDATION = { repo: 'nitro', file: 'validator/valnode/validation_api.go' } as const;
const VALIDATION_JSON = { repo: 'nitro', file: 'validator/server_api/json.go' } as const;
const GLOBAL_STATE = {
  repo: 'nitro',
  file: 'validator/execution_state.go',
  name: 'GoGlobalState',
} as const;
const VALIDATION_INPUT = [
  { ...VALIDATION_JSON, name: 'InputJSON' },
  { ...VALIDATION_JSON, name: 'BatchInfoJson' },
  GLOBAL_STATE,
];

const METHODS: Record<string, Method> = {
  arb_getRawBlockMetadata: {
    ...API,
    receiver: 'ArbAPI',
    name: 'GetRawBlockMetadata',
    structs: [{ ...API, name: 'NumberAndBlockMetadata' }],
  },
  arb_checkPublisherHealth: { ...API, receiver: 'ArbAPI', name: 'CheckPublisherHealth' },
  arb_getMinRequiredNitroVersion: {
    ...VERSION_ALERTER,
    receiver: 'Server',
    name: 'GetMinRequiredNitroVersion',
    structs: [{ ...VERSION_ALERTER, name: 'MinRequiredNitroVersionResult' }],
  },
  arbdebug_pricingModel: {
    ...API,
    receiver: 'ArbDebugAPI',
    name: 'PricingModel',
    structs: [{ ...API, name: 'PricingModelHistory' }],
  },
  arbdebug_timeoutQueueHistory: {
    ...API,
    receiver: 'ArbDebugAPI',
    name: 'TimeoutQueueHistory',
    structs: [{ ...API, name: 'TimeoutQueueHistory' }],
  },
  arbdebug_timeoutQueue: {
    ...API,
    receiver: 'ArbDebugAPI',
    name: 'TimeoutQueue',
    structs: [{ ...API, name: 'TimeoutQueue' }],
  },
  arbtrace_call: { ...API, receiver: 'ArbTraceForwarderAPI', name: 'Call' },
  eth_sendRawTransactionSync: {
    repo: 'geth',
    file: 'internal/ethapi/api.go',
    receiver: 'TransactionAPI',
    name: 'SendRawTransactionSync',
  },
  eth_sendRawTransactionConditional: {
    repo: 'geth',
    file: 'arbitrum/conditionaltx.go',
    receiver: 'ArbTransactionAPI',
    name: 'SendRawTransactionConditional',
    structs: [
      { ...TXOPTIONS, name: 'ConditionalOptions' },
      { ...TXOPTIONS, name: 'RootHashOrSlots' },
    ],
  },
  daprovider_store: { ...PROVIDER, receiver: 'WriterServer', name: 'Store', structs: [DA_CERT] },
  daprovider_startChunkedStore: {
    ...PROVIDER,
    receiver: 'WriterServer',
    name: 'StartChunkedStore',
    structs: [STREAM],
  },
  daprovider_sendChunk: { ...PROVIDER, receiver: 'WriterServer', name: 'SendChunk' },
  daprovider_commitChunkedStore: {
    ...PROVIDER,
    receiver: 'WriterServer',
    name: 'CommitChunkedStore',
    structs: [DA_CERT],
  },
  daprovider_getMaxMessageSize: {
    ...PROVIDER,
    receiver: 'WriterServer',
    name: 'GetMaxMessageSize',
    structs: [{ ...SERVER_API, name: 'MaxMessageSizeResult' }],
  },
  daprovider_getSupportedHeaderBytes: {
    ...PROVIDER,
    receiver: 'ReaderServer',
    name: 'GetSupportedHeaderBytes',
    structs: [{ ...SERVER_API, name: 'SupportedHeaderBytesResult' }],
  },
  daprovider_recoverPayload: {
    ...PROVIDER,
    receiver: 'ReaderServer',
    name: 'RecoverPayload',
    structs: [{ ...DA_READER, name: 'PayloadResult' }],
  },
  daprovider_collectPreimages: {
    ...PROVIDER,
    receiver: 'ReaderServer',
    name: 'CollectPreimages',
    structs: [{ ...DA_READER, name: 'PreimagesResult' }],
  },
  daprovider_recoverPayloadAndPreimages: {
    ...PROVIDER,
    receiver: 'ReaderServer',
    name: 'RecoverPayloadAndPreimages',
    structs: [{ ...DA_READER, name: 'PayloadAndPreimagesResult' }],
  },
  daprovider_generateReadPreimageProof: {
    ...PROVIDER,
    receiver: 'ValidatorServer',
    name: 'GenerateReadPreimageProof',
    structs: [{ ...SERVER_API, name: 'GenerateReadPreimageProofResult' }],
  },
  daprovider_generateCertificateValidityProof: {
    ...PROVIDER,
    receiver: 'ValidatorServer',
    name: 'GenerateCertificateValidityProof',
    structs: [{ ...SERVER_API, name: 'GenerateCertificateValidityProofResult' }],
  },
  das_store: {
    ...ANYTRUST,
    receiver: 'RPCServer',
    name: 'Store',
    structs: [{ ...ANYTRUST, name: 'StoreResult' }],
  },
  das_startChunkedStore: {
    ...ANYTRUST,
    receiver: 'RPCServer',
    name: 'StartChunkedStore',
    structs: [STREAM],
  },
  das_sendChunk: { ...ANYTRUST, receiver: 'RPCServer', name: 'SendChunk' },
  das_commitChunkedStore: {
    ...ANYTRUST,
    receiver: 'RPCServer',
    name: 'CommitChunkedStore',
    structs: [{ ...ANYTRUST, name: 'StoreResult' }],
  },
  das_healthCheck: { ...ANYTRUST, receiver: 'RPCServer', name: 'HealthCheck' },
  validation_name: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'Name' },
  validation_capacity: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'Capacity' },
  validation_room: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'Room' },
  validation_validate: {
    ...VALIDATION,
    receiver: 'ExecServerAPI',
    name: 'Validate',
    structs: VALIDATION_INPUT,
  },
  validation_wasmModuleRoots: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'WasmModuleRoots' },
  validation_stylusArchs: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'StylusArchs' },
  validation_createExecutionRun: {
    ...VALIDATION,
    receiver: 'ExecServerAPI',
    name: 'CreateExecutionRun',
    structs: VALIDATION_INPUT,
  },
  validation_getStepAt: {
    ...VALIDATION,
    receiver: 'ExecServerAPI',
    name: 'GetStepAt',
    structs: [{ ...VALIDATION_JSON, name: 'MachineStepResultJson' }, GLOBAL_STATE],
  },
  validation_getMachineHashesWithStepSize: {
    ...VALIDATION,
    receiver: 'ExecServerAPI',
    name: 'GetMachineHashesWithStepSize',
  },
  validation_getProofAt: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'GetProofAt' },
  validation_prepareRange: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'PrepareRange' },
  validation_execKeepAlive: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'ExecKeepAlive' },
  validation_checkAlive: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'CheckAlive' },
  validation_closeExec: { ...VALIDATION, receiver: 'ExecServerAPI', name: 'CloseExec' },
};

/** Exported methods on a documented receiver that the reference does not cover yet. */
const UNDOCUMENTED = new Set([
  'arb_maintenanceStatus',
  'arbtrace_callMany',
  'arbtrace_replayBlockTransactions',
  'arbtrace_replayTransaction',
  'arbtrace_transaction',
  'arbtrace_get',
  'arbtrace_block',
  'arbtrace_filter',
  'das_expirationPolicy',
]);

/** go-ethereum's standard `eth` receiver: its other methods are Ethereum's, not Arbitrum's. */
const NOT_INVENTORIED = new Set(['TransactionAPI']);

const { values } = parseArgs({ options: { nitro: { type: 'string' } } });
const local = values.nitro ?? process.env.NITRO_REPO_PATH;
const workDir = local ? undefined : mkdtempSync(join(tmpdir(), 'nitro-json-rpc-'));
const nitro = local ?? join(workDir as string, 'nitro');
const cache = new Map<string, string>();

function source({ repo, file }: Decl): string {
  const key = `${repo}:${file}`;
  if (!cache.has(key)) {
    const [dir, rev] =
      repo === 'nitro' ? [nitro, NITRO_TAG] : [`${nitro}/go-ethereum`, GETH_COMMIT];
    cache.set(
      key,
      execFileSync('git', ['-C', dir, 'show', `${rev}:${file}`], { encoding: 'utf8' }),
    );
  }
  return cache.get(key) as string;
}

function version(decl: Decl): string {
  return decl.repo === 'nitro' ? `nitro ${NITRO_TAG}` : `go-ethereum ${GETH_COMMIT.slice(0, 7)}`;
}

function header(decl: Decl, text: string): string {
  return `// ${version(decl)} ${decl.file}:${lineOf(source(decl), text)}\n${text}`;
}

/** Every exported method on the receivers that METHODS documents, by JSON-RPC name. */
function inventory(): Map<string, FoundMethod> {
  const found = new Map<string, FoundMethod>();
  for (const [id, method] of Object.entries(METHODS)) {
    if (NOT_INVENTORIED.has(method.receiver)) continue;
    const namespace = id.slice(0, id.indexOf('_'));
    for (const { name, line } of goExportedMethods(source(method), method.receiver)) {
      found.set(`${namespace}_${name[0]?.toLowerCase()}${name.slice(1)}`, {
        file: method.file,
        line,
        url: sourceUrl(method, line),
      });
    }
  }
  return found;
}

/** A shallow clone of the pinned tag, with the go-ethereum submodule at the commit it pins. */
function cloneNitro(): void {
  console.log(`cloning ${NITRO_URL} at ${NITRO_TAG} (shallow)`);
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'advice.detachedHead=false', ...args], { stdio: 'inherit' });
  git('clone', '--depth', '1', '--branch', NITRO_TAG, '--quiet', NITRO_URL, nitro);
  git('-C', nitro, 'submodule', 'update', '--init', '--depth', '1', '--quiet', 'go-ethereum');
}

function sourceUrl(decl: Decl, line: number): string {
  const [repo, rev] = decl.repo === 'nitro' ? ['nitro', NITRO_TAG] : ['go-ethereum', GETH_COMMIT];
  return `https://github.com/OffchainLabs/${repo}/blob/${rev}/${decl.file}#L${line}`;
}

function sourceLink(method: Method, signature: string): { description: string; url: string } {
  const line = lineOf(source(method), signature);
  return {
    description: `${version(method)} \`${method.file}:${line}\``,
    url: sourceUrl(method, line),
  };
}

try {
  if (workDir) cloneNitro();
  const documented = new Set(
    Object.keys(METHODS).filter((id) => !NOT_INVENTORIED.has(METHODS[id]?.receiver ?? '')),
  );
  const changes = methodInventoryChanges(inventory(), documented, UNDOCUMENTED);
  if (changes.added.length > 0 || changes.removed.length > 0) {
    const message = inventoryFailureMessage(changes, NITRO_TAG);
    appendStepSummary(message);
    throw new Error(message);
  }

  const doc = JSON.parse(readFileSync(SPEC, 'utf8'));
  for (const { post } of Object.values<{ post: Record<string, unknown> }>(doc.paths)) {
    const id = post.operationId as string;
    const method = METHODS[id];
    if (!method) throw new Error(`${SPEC}: ${id} has no entry in METHODS`);
    const signature = goMethodSignature(source(method), method.receiver, method.name);
    const blocks = [header(method, signature)];
    for (const struct of method.structs ?? []) {
      blocks.push(header(struct, goStructType(source(struct), struct.name)));
    }
    post.externalDocs = sourceLink(method, signature);
    post['x-arbitrum-go'] = blocks.join('\n\n');
  }
  writeFileSync(SPEC, JSON.stringify(doc, null, 2));
  execFileSync(process.execPath, ['scripts/generate-openapi-spike.ts'], { stdio: 'inherit' });
  // Neither script writes the shape `pnpm format:check` expects.
  const generated = [SPEC, ...GENERATED];
  execFileSync('pnpm', ['exec', 'prettier', '--write', '--log-level', 'warn', ...generated], {
    stdio: 'inherit',
  });
} finally {
  if (workDir) rmSync(workDir, { recursive: true, force: true });
}
