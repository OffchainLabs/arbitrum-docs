/**
 * What `scripts/contract-addresses-fetch.ts` and `scripts/generate-contract-addresses.ts` need
 * that is neither in `@arbitrum/sdk` nor readable from a chain: the chains to render, the RPCs
 * to read them through, the networks the factory page lists, and two sets of addresses.
 *
 * Do NOT add an address here that has another source, it would drift:
 * - `@arbitrum/sdk` supplies inbox, sequencerInbox, bridge, outbox, classic outboxes, and the
 *   full token bridge (gateways, WETH, proxy admins, multicall).
 * - `pnpm contracts:fetch` writes the rollup, the core proxy admin, the fraud-proof contracts and
 *   the canonical factories to the snapshot `scripts/data/contract-addresses.json`.
 *
 * Maintained by hand: `resourceConstraintManager`, which no contract points to, and
 * `precompiles`, which are protocol constants.
 */
import type { FactoryNetwork } from '../lib/contract-addresses-snapshot.ts';
import type { AddressesByChain, Chain } from '../lib/contract-addresses.ts';

/** The chains this partial renders, and the keys every per-chain map below is indexed by. */
export type ChainKey = 'arbOne' | 'nova' | 'sepolia';

/**
 * The chains rendered as columns, in column order.
 *
 * `childId` is the Arbitrum chain, `parentId` the chain its protocol contracts are deployed on.
 * Both are passed to `<AEL chainID={…} />`, which maps them to an explorer.
 */
export const chains: ReadonlyArray<Chain<ChainKey>> = [
  { key: 'arbOne', label: 'Arbitrum One', childId: 42161, parentId: 1 },
  { key: 'nova', label: 'Arbitrum Nova', childId: 42170, parentId: 1 },
  { key: 'sepolia', label: 'Arbitrum Sepolia', childId: 421614, parentId: 11155111 },
];

/**
 * A public, read-only RPC per parent chain id. `contracts:fetch` reads the Bridge, the rollup and
 * the fraud-proof contracts through these. No credential is needed.
 */
export const parentRpcUrls: Readonly<Record<number, string>> = {
  1: 'https://ethereum-rpc.publicnode.com',
  11155111: 'https://ethereum-sepolia-rpc.publicnode.com',
};

/** The networks the canonical-factory page lists, in row order. */
export const factoryNetworks: ReadonlyArray<FactoryNetwork> = [
  { label: 'Ethereum', chainId: 1 },
  { label: 'Arbitrum One', chainId: 42161 },
  { label: 'Arbitrum Nova', chainId: 42170 },
  { label: 'Base', chainId: 8453 },
  { label: 'Sepolia', chainId: 11155111 },
  { label: 'Arbitrum Sepolia', chainId: 421614 },
  { label: 'Base Sepolia', chainId: 84532 },
];

/**
 * Resource constraint manager, deployed on the child chain (L2). Not deployed on every chain,
 * so a missing key renders an empty cell.
 */
export const resourceConstraintManager: AddressesByChain<ChainKey> = {
  arbOne: '0x8F59C7A53b883563B34cbBb6fF021B03973e823a',
  nova: '0x653e31e11769a9c6feE825E4BC822753DE2286B7',
};

/**
 * Precompiles: protocol constants deployed at the same address on every Arbitrum chain.
 * Order here is the order rendered in the table.
 */
export const precompiles: ReadonlyArray<readonly [name: string, address: string]> = [
  ['ArbAddressTable', '0x0000000000000000000000000000000000000066'],
  ['ArbAggregator', '0x000000000000000000000000000000000000006D'],
  ['ArbFunctionTable', '0x0000000000000000000000000000000000000068'],
  ['ArbGasInfo', '0x000000000000000000000000000000000000006C'],
  ['ArbInfo', '0x0000000000000000000000000000000000000065'],
  ['ArbOwner', '0x0000000000000000000000000000000000000070'],
  ['ArbOwnerPublic', '0x000000000000000000000000000000000000006B'],
  ['ArbRetryableTx', '0x000000000000000000000000000000000000006E'],
  ['ArbStatistics', '0x000000000000000000000000000000000000006F'],
  ['ArbSys', '0x0000000000000000000000000000000000000064'],
  ['ArbWasm', '0x0000000000000000000000000000000000000071'],
  ['ArbWasmCache', '0x0000000000000000000000000000000000000072'],
  ['NodeInterface', '0x00000000000000000000000000000000000000C8'],
];
