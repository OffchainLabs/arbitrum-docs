/**
 * The contract-address snapshot: its shape, its validation, and the parsing of the Chain SDK
 * source text the factory addresses come from.
 *
 * `scripts/contract-addresses-fetch.ts` reads the chains and GitHub and writes the snapshot;
 * `scripts/generate-contract-addresses.ts` reads the snapshot and writes the partials. Everything
 * here is pure, so `contract-addresses-snapshot.test.ts` runs without a network.
 */
import { getAddress } from '@ethersproject/address';

import type { AddressesByChain, Chain } from './contract-addresses.ts';

export const SNAPSHOT_PATH = 'scripts/data/contract-addresses.json';

/** The fraud-proof contracts, in rendering order. */
export const FRAUD_PROOF_CONTRACTS = [
  'ChallengeManager',
  'OneStepProver0',
  'OneStepProverMemory',
  'OneStepProverMath',
  'OneStepProverHostIo',
  'OneStepProofEntry',
] as const;

export type FraudProofContract = (typeof FRAUD_PROOF_CONTRACTS)[number];

/**
 * The canonical factories, in rendering order. `exportName` is the constant that holds the
 * address map in `src/contracts/<name>/v<version>.ts` of the Chain SDK.
 */
export const FACTORIES = [
  { name: 'RollupCreator', exportName: 'rollupCreatorAddress' },
  { name: 'TokenBridgeCreator', exportName: 'tokenBridgeCreatorAddress' },
] as const;

export type FactoryName = (typeof FACTORIES)[number]['name'];

/** One network the factory page lists. */
export interface FactoryNetwork {
  label: string;
  chainId: number;
}

/** What the fetch reads from the parent chain for one Arbitrum chain. */
export interface ChainSnapshot {
  /** `rollup()` of the Bridge. */
  rollup: string;
  /** The EIP-1967 admin of the Bridge proxy. */
  coreProxyAdmin: string;
  fraudProof: Record<FraudProofContract, string>;
}

/** One factory: the Chain SDK version the addresses belong to, and one address per chain id. */
export interface FactorySnapshot {
  version: string;
  addresses: Record<string, string>;
}

/** The shape of `scripts/data/contract-addresses.json`. `chains` is keyed by `chain.key`. */
export interface ContractAddressSnapshot<K extends string = string> {
  chains: Record<K, ChainSnapshot>;
  factories: Record<FactoryName, FactorySnapshot>;
}

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The version the index of a Chain SDK contract directory re-exports, which is the latest one.
 *
 * @param indexSource the text of `src/contracts/<name>/index.ts`
 * @throws when the index does not re-export exactly one `./v<version>` file
 */
export function parseLatestVersion(indexSource: string): string {
  const versions = [...indexSource.matchAll(/^export \* from '\.\/v(\d+(?:\.\d+)*)';$/gm)];
  if (versions.length !== 1) {
    throw new Error(
      `expected the index to re-export one version file, found ${versions.length}: ` +
        JSON.stringify(indexSource),
    );
  }
  return versions[0][1];
}

/**
 * The `{ chainId: address }` map a Chain SDK version file exports as `exportName`.
 *
 * @throws when the export is absent, is empty, or holds an entry that is not `<id>: '<address>',`
 */
export function parseAddressMap(source: string, exportName: string): Record<string, string> {
  const pattern = new RegExp(`^export const ${exportName} = \\{\\n([\\s\\S]*?)\\} as const;$`, 'm');
  const body = pattern.exec(source)?.[1];
  if (body === undefined) throw new Error(`no \`export const ${exportName} = {…} as const\` found`);

  const addresses: Record<string, string> = {};
  for (const line of body.split('\n')) {
    const entry = line.trim();
    if (entry === '') continue;
    const match = /^(\d+): '(0x[0-9a-fA-F]{40})',$/.exec(entry);
    if (!match) throw new Error(`${exportName}: cannot read the entry ${JSON.stringify(entry)}`);
    addresses[match[1]] = match[2];
  }
  if (Object.keys(addresses).length === 0) throw new Error(`${exportName}: no address in the map`);
  return addresses;
}

/** `value` as an EIP-55 address. Throws, with `context`, on anything else or the zero address. */
function validAddress(value: unknown, context: string): string {
  if (typeof value !== 'string') {
    throw new Error(`${context}: expected an address, got ${JSON.stringify(value)}`);
  }
  let address: string;
  try {
    address = getAddress(value);
  } catch (error) {
    throw new Error(`${context}: not a valid address: ${JSON.stringify(value)}`, { cause: error });
  }
  if (address === ZERO_ADDRESS) throw new Error(`${context}: zero address`);
  return address;
}

function validateChain(key: string, value: unknown): ChainSnapshot {
  const context = `contract-address snapshot: ${key}`;
  if (!isRecord(value)) throw new Error(`${context}: missing`);
  const fraudProof = isRecord(value.fraudProof) ? value.fraudProof : {};
  return {
    rollup: validAddress(value.rollup, `${context}: rollup`),
    coreProxyAdmin: validAddress(value.coreProxyAdmin, `${context}: coreProxyAdmin`),
    fraudProof: Object.fromEntries(
      FRAUD_PROOF_CONTRACTS.map((name) => [
        name,
        validAddress(fraudProof[name], `${context}: fraudProof.${name}`),
      ]),
    ) as Record<FraudProofContract, string>,
  };
}

function validateFactory(
  name: string,
  value: unknown,
  factoryNetworks: ReadonlyArray<FactoryNetwork>,
): FactorySnapshot {
  const context = `contract-address snapshot: ${name}`;
  if (!isRecord(value)) throw new Error(`${context}: missing`);
  const { version } = value;
  if (typeof version !== 'string' || !/^\d+(\.\d+)*$/.test(version)) {
    throw new Error(
      `${context}: version: expected digits and dots, got ${JSON.stringify(version)}`,
    );
  }
  const addresses = isRecord(value.addresses) ? value.addresses : {};
  for (const network of factoryNetworks) {
    if (!(String(network.chainId) in addresses)) {
      throw new Error(`${context}: no address for ${network.label} (${network.chainId})`);
    }
  }
  return {
    version,
    addresses: Object.fromEntries(
      Object.entries(addresses).map(([chainId, address]) => [
        chainId,
        validAddress(address, `${context}: ${chainId}`),
      ]),
    ),
  };
}

/**
 * Check a parsed snapshot and return it typed, with every address in its EIP-55 form.
 *
 * @throws naming the chain or factory and the field, on a missing chain, a missing contract, a
 *   factory with no address for a network in `factoryNetworks`, an invalid address, or the zero
 *   address
 */
export function validateSnapshot<K extends string>(
  value: unknown,
  chains: ReadonlyArray<Chain<K>>,
  factoryNetworks: ReadonlyArray<FactoryNetwork>,
): ContractAddressSnapshot<K> {
  if (!isRecord(value) || !isRecord(value.chains) || !isRecord(value.factories)) {
    throw new Error('contract-address snapshot: expected { chains, factories } at the top level');
  }
  const snapshotChains = {} as Record<K, ChainSnapshot>;
  for (const chain of chains) {
    snapshotChains[chain.key] = validateChain(chain.key, value.chains[chain.key]);
  }
  const factories = {} as Record<FactoryName, FactorySnapshot>;
  for (const { name } of FACTORIES) {
    factories[name] = validateFactory(name, value.factories[name], factoryNetworks);
  }
  return { chains: snapshotChains, factories };
}

/** The snapshot as the per-chain rows `buildContent` renders. */
export interface SnapshotRows<K extends string> {
  rollup: Record<K, string>;
  coreProxyAdmin: Record<K, string>;
  /** Key order is row order. */
  fraudProof: Record<string, Record<K, string>>;
  /** Key order is row order. Each address is the factory on the Arbitrum chain itself. */
  factories: Record<string, AddressesByChain<K>>;
}

/** Turn a validated snapshot into rows keyed by `chain.key`. */
export function snapshotRows<K extends string>(
  snapshot: ContractAddressSnapshot<K>,
  chains: ReadonlyArray<Chain<K>>,
): SnapshotRows<K> {
  const perChain = <V extends string | undefined>(pick: (chain: Chain<K>) => V): Record<K, V> =>
    Object.fromEntries(chains.map((c) => [c.key, pick(c)])) as Record<K, V>;

  return {
    rollup: perChain((c) => snapshot.chains[c.key].rollup),
    coreProxyAdmin: perChain((c) => snapshot.chains[c.key].coreProxyAdmin),
    fraudProof: Object.fromEntries(
      FRAUD_PROOF_CONTRACTS.map((name) => [
        name,
        perChain((c) => snapshot.chains[c.key].fraudProof[name]),
      ]),
    ),
    factories: Object.fromEntries(
      FACTORIES.map(({ name }) => [
        name,
        perChain((c): string | undefined => snapshot.factories[name].addresses[String(c.childId)]),
      ]),
    ),
  };
}
