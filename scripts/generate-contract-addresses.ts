/**
 * generate-contract-addresses: regenerate the two contract-address partials.
 *
 * Usage:
 *   pnpm contracts:generate          # write both partials under content/partials/
 *   pnpm contracts:check             # exit 1, with a diff summary, when a committed partial is stale
 *
 * Outputs:
 * - `_reference-arbitrum-contract-addresses-partial.mdx`, the reference page.
 * - `_reference-canonical-factory-contracts-partial.mdx`, the factory table of the
 *   canonical-factory page.
 *
 * Sources of truth:
 * - `@arbitrum/sdk` for inbox, sequencerInbox, bridge, outbox, classic outboxes, gateways, WETH,
 *   proxy admins and multicall. These follow when the SDK devDependency is bumped.
 * - The snapshot `scripts/data/contract-addresses.json`, which only `pnpm contracts:fetch`
 *   writes, for the rollup, the core proxy admin, the fraud-proof contracts and the canonical
 *   factories.
 * - `scripts/data/contract-addresses.data.ts` for the resource constraint manager and the
 *   constant precompile addresses.
 *
 * This makes no network calls: the SDK ships its network registry as data and the snapshot is a
 * committed file, so a run is offline and deterministic.
 */
import { getArbitrumNetwork } from '@arbitrum/sdk';
import fs from 'node:fs';
import path from 'node:path';
import type { Options as PrettierOptions } from 'prettier';

import * as data from './data/contract-addresses.data.ts';
import {
  FACTORIES,
  SNAPSHOT_PATH,
  snapshotRows,
  validateSnapshot,
} from './lib/contract-addresses-snapshot.ts';
import { buildContent, buildFactoryContent } from './lib/contract-addresses.ts';
import { StaleFileError, isCheckMode, runScript, writeOrCheck } from './lib/generated-partial.ts';
import { diffSummary } from './lib/line-diff.ts';

const OUTPUT_PATH = path.join(
  'content',
  'partials',
  '_reference-arbitrum-contract-addresses-partial.mdx',
);

const FACTORY_OUTPUT_PATH = path.join(
  'content',
  'partials',
  '_reference-canonical-factory-contracts-partial.mdx',
);

/**
 * Prettier options for the generated `.mdx` partial, matching `generate-precompile-tables.ts`.
 *
 * `.prettierignore` excludes `**\/*.mdx` from `pnpm format`, so nothing else reformats this file
 * and the generator owns its shape. `printWidth: 9999` keeps each `<AEL>` tag on one line, which
 * is what the committed partial already looks like, so regenerating produces no formatting churn.
 * Prettier is also what aligns the table columns, so the generator emits loose pipes and lets the
 * formatter settle on one canonical width.
 */
const MDX_FORMAT: PrettierOptions = {
  parser: 'mdx',
  printWidth: 9999,
  proseWrap: 'preserve',
  plugins: [],
};

/** Write or check one partial. On a stale file, print which lines differ before rethrowing. */
async function emit(outputPath: string, content: string, check: boolean): Promise<void> {
  try {
    await writeOrCheck(outputPath, content, { check, overrides: MDX_FORMAT });
  } catch (error) {
    // "The file is stale" does not say whether an address moved or only whitespace did, which is
    // exactly what a reviewer of the regenerated file needs to know. `writeOrCheck`
    // hands back the text it formatted, so this prints the diff without formatting it again.
    if (error instanceof StaleFileError && error.formatted !== undefined) {
      const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf-8') : '';
      console.error(diffSummary(current, error.formatted));
    }
    throw error;
  }
}

async function main(): Promise<void> {
  const check = isCheckMode();

  const { chains, factoryNetworks, resourceConstraintManager, precompiles } = data;
  const snapshot = validateSnapshot(
    JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf-8')),
    chains,
    factoryNetworks,
  );
  const { rollup, ...fetched } = snapshotRows(snapshot, chains);

  // The rollup comes from the snapshot, which reads it from the Bridge, because the SDK has
  // carried a replaced rollup address before. Everything else on the network object is the SDK's.
  const networks = Object.fromEntries(
    chains.map((c) => {
      const network = getArbitrumNetwork(c.childId);
      return [c.key, { ...network, ethBridge: { ...network.ethBridge, rollup: rollup[c.key] } }];
    }),
  );

  await emit(
    OUTPUT_PATH,
    buildContent({
      chains,
      networks,
      data: { ...fetched, resourceConstraintManager, precompiles },
    }),
    check,
  );
  await emit(
    FACTORY_OUTPUT_PATH,
    buildFactoryContent({
      networks: factoryNetworks,
      factories: FACTORIES.map(({ name }) => ({
        name,
        addresses: snapshot.factories[name].addresses,
      })),
    }),
    check,
  );

  console.log(
    check
      ? 'contract addresses: up to date.'
      : `contract addresses: rendered ${chains.length} chain column(s) and ` +
          `${factoryNetworks.length} factory network(s).`,
  );
}

runScript(main);
