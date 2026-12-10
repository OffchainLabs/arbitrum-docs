/**
 * contract-addresses-fetch: read the addresses `@arbitrum/sdk` does not carry and write the
 * snapshot scripts/data/contract-addresses.json.
 *
 * Usage:
 *   pnpm contracts:fetch        # public RPCs and raw.githubusercontent.com, no credentials
 *
 * This is the only step that talks to a network. It never writes a partial; run
 * `pnpm contracts:generate` afterwards.
 *
 * Per Arbitrum chain, on its parent chain, starting from the Bridge address in `@arbitrum/sdk`:
 * - the rollup is `rollup()` of the Bridge;
 * - the core proxy admin is the EIP-1967 admin slot of the Bridge proxy;
 * - the ChallengeManager is `challengeManager()` of the rollup, the OneStepProofEntry is its
 *   `oneStepProofEntry()`, and the four provers are getters of that entry.
 *
 * No contract points to the canonical factories, so those come from the Chain SDK repository:
 * `src/contracts/<name>/index.ts` re-exports the latest version file, which holds one address per
 * chain id. The SDK itself cannot be a dependency here, it requires a newer Node.
 *
 * A failed read names the chain and the RPC, or the URL, and exits 1. A run with no content
 * change writes nothing.
 */
import { getArbitrumNetwork } from '@arbitrum/sdk';
import path from 'node:path';
import { type Address, createPublicClient, getAddress, http, parseAbi } from 'viem';

import {
  type ChainKey,
  chains,
  factoryNetworks,
  parentRpcUrls,
} from './data/contract-addresses.data.ts';
import {
  type ChainSnapshot,
  type ContractAddressSnapshot,
  FACTORIES,
  type FactorySnapshot,
  SNAPSHOT_PATH,
  parseAddressMap,
  parseLatestVersion,
  validateSnapshot,
} from './lib/contract-addresses-snapshot.ts';
import type { Chain } from './lib/contract-addresses.ts';
import { runScript, writeOrCheck } from './lib/generated-partial.ts';

const CHAIN_SDK_CONTRACTS =
  'https://raw.githubusercontent.com/OffchainLabs/arbitrum-chain-sdk/main/src/contracts';

/** `bytes32(uint256(keccak256('eip1967.proxy.admin')) - 1)`. */
const EIP1967_ADMIN_SLOT = '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103';

const abi = parseAbi([
  'function rollup() view returns (address)',
  'function challengeManager() view returns (address)',
  'function oneStepProofEntry() view returns (address)',
  'function prover0() view returns (address)',
  'function proverMem() view returns (address)',
  'function proverMath() view returns (address)',
  'function proverHostIo() view returns (address)',
]);

type Getter = (typeof abi)[number]['name'];

async function readChain(chain: Chain): Promise<ChainSnapshot> {
  const rpcUrl = parentRpcUrls[chain.parentId];
  if (!rpcUrl) throw new Error(`${chain.label}: no RPC for parent chain ${chain.parentId}`);
  const client = createPublicClient({ transport: http(rpcUrl) });
  const call = (address: Address, functionName: Getter): Promise<Address> =>
    client.readContract({ address, abi, functionName });

  const { bridge, rollup: sdkRollup } = getArbitrumNetwork(chain.childId).ethBridge;
  try {
    const rollup = await call(getAddress(bridge), 'rollup');
    if (rollup !== getAddress(sdkRollup)) {
      console.warn(
        `${chain.label}: the Bridge points to rollup ${rollup}, @arbitrum/sdk lists ` +
          `${getAddress(sdkRollup)}. The snapshot records the Bridge's.`,
      );
    }

    const adminSlot = await client.getStorageAt({
      address: getAddress(bridge),
      slot: EIP1967_ADMIN_SLOT,
    });
    if (!adminSlot) throw new Error(`the Bridge ${bridge} has no EIP-1967 admin slot`);

    const challengeManager = await call(rollup, 'challengeManager');
    const proofEntry = await call(challengeManager, 'oneStepProofEntry');
    return {
      rollup,
      // The slot is a 32-byte word; the address is its last 20 bytes.
      coreProxyAdmin: getAddress(`0x${adminSlot.slice(-40)}`),
      fraudProof: {
        ChallengeManager: challengeManager,
        OneStepProver0: await call(proofEntry, 'prover0'),
        OneStepProverMemory: await call(proofEntry, 'proverMem'),
        OneStepProverMath: await call(proofEntry, 'proverMath'),
        OneStepProverHostIo: await call(proofEntry, 'proverHostIo'),
        OneStepProofEntry: proofEntry,
      },
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${chain.label} (${rpcUrl}): contract read failed: ${reason}`, {
      cause: error,
    });
  }
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

async function readFactory(name: string, exportName: string): Promise<FactorySnapshot> {
  const directory = `${CHAIN_SDK_CONTRACTS}/${name}`;
  try {
    const version = parseLatestVersion(await fetchText(`${directory}/index.ts`));
    const source = await fetchText(`${directory}/v${version}.ts`);
    // The SDK also lists local test nodes and chains the docs do not cover. Keeping only the
    // listed networks stops a change on one of those from opening a refresh PR.
    const all = parseAddressMap(source, exportName);
    const listed = factoryNetworks.map((n) => String(n.chainId)).filter((id) => id in all);
    return { version, addresses: Object.fromEntries(listed.map((id) => [id, all[id]])) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${name} (${directory}): Chain SDK read failed: ${reason}`, { cause: error });
  }
}

async function main(): Promise<void> {
  const read = { chains: {}, factories: {} } as ContractAddressSnapshot<ChainKey>;
  for (const chain of chains) read.chains[chain.key] = await readChain(chain);
  for (const { name, exportName } of FACTORIES) {
    read.factories[name] = await readFactory(name, exportName);
  }
  const snapshot = validateSnapshot(read, chains, factoryNetworks);

  const changed = await writeOrCheck(
    path.join(process.cwd(), SNAPSHOT_PATH),
    JSON.stringify(snapshot, null, 2) + '\n',
    { check: false },
  );
  const outcome = changed ? 'changed' : 'unchanged';
  console.log(
    `contract-addresses-fetch: ${chains.length} chain(s) and ${FACTORIES.length} factories read; ` +
      `snapshot ${outcome}.`,
  );
}

runScript(main);
