// Every redirect on this site. Consumed by next.config.ts, which also derives a `.md` twin for
// each entry that lands on a documentation page (lib/markdown-redirects.ts), so list the HTML URL only.
//
// Two blocks:
//   - Between the AUTO-GENERATED markers: one entry per moved page, appended by `pnpm move-doc`.
//   - After them: legacy docs.arbitrum.io URLs pointing at this site's root paths, maintained by
//     hand. See INTERNALS.md#redirects for how to pick a destination.
//
// Permanence. An entry is `permanent: true` (308) when its source was a canonical page route on
// docs.arbitrum.io (one of the 293 page routes master published), a file master published at that
// URL, or a moved URL this site used to serve (every move-doc entry). `/welcome/get-started` keeps
// the 308 master gave it. Every other legacy entry is `permanent: false` (307): those URLs were
// already redirects on master, and a temporary answer keeps the mapping free to change.
//
// `pnpm test` (scripts/lib/redirects-config.test.ts) asserts that every internal destination is a
// page under content/docs or a file under public/, that no source is a live page, that nothing
// chains, and that no source is listed twice, over this list and the derived `.md` twins. After a
// move, fix any entry it reports by hand.

/** The shape `next.config.ts` hands to Next. */
export type Redirect = { source: string; destination: string; permanent: boolean };

export const redirects: Redirect[] = [
  // AUTO-GENERATED REDIRECTS START
  {
    source: '/launch-arbitrum-chain/run-a-node/run-batch-poster',
    destination: '/launch-arbitrum-chain/run-a-node/batch-poster',
    permanent: true,
  },
  {
    source: '/launch-arbitrum-chain/run-a-node/run-split-validator-node',
    destination: '/launch-arbitrum-chain/run-a-node/split-validator-node',
    permanent: true,
  },
  {
    source: '/launch-arbitrum-chain/run-a-node/high-availability-sequencer-docs',
    destination: '/launch-arbitrum-chain/run-a-node/high-availability-sequencer',
    permanent: true,
  },
  {
    source: '/run-a-node/run-batch-poster',
    destination: '/launch-arbitrum-chain/run-a-node/batch-poster',
    permanent: true,
  },
  {
    source: '/run-a-node/run-split-validator-node',
    destination: '/launch-arbitrum-chain/run-a-node/split-validator-node',
    permanent: true,
  },
  {
    source: '/run-a-node/high-availability-sequencer-docs',
    destination: '/launch-arbitrum-chain/run-a-node/high-availability-sequencer',
    permanent: true,
  },
  {
    source: '/run-a-node/nitro/node-tuning-and-monitoring',
    destination: '/run-a-node/nitro/node-tuning',
    permanent: true,
  },
  {
    source: '/arbitrum-essentials/precompiles/reference',
    destination: '/arbitrum-essentials/precompiles',
    permanent: true,
  },
  {
    source: '/arbitrum-essentials/nodeinterface/reference',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: true,
  },
  // AUTO-GENERATED REDIRECTS END
  // The NodeInterface overview was merged into the NodeInterface page.
  {
    source: '/arbitrum-essentials/nodeinterface/overview',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: true,
  },
  // The precompiles overview was merged into the precompiles page.
  {
    source: '/arbitrum-essentials/precompiles/overview',
    destination: '/arbitrum-essentials/precompiles',
    permanent: true,
  },
  // The Crossmint page was removed at Crossmint's request.
  {
    source: '/third-party-docs/Crossmint/crossmint',
    destination: '/third-party-docs',
    permanent: true,
  },

  // Docusaurus served the audit-report PDFs at content-hashed paths
  // (`/assets/files/<name>-<32 hex>.pdf`). The same files are in public/audit-reports/.
  {
    source: '/assets/files/:name([^/]+)-:hash([0-9a-f]{32}).pdf',
    destination: '/audit-reports/:name.pdf',
    permanent: true,
  },

  // Master's generated category pages and its empty blog listing. Fumadocs builds no category
  // index, so each goes to the category's first page. Temporary, as there is no one-to-one page.
  {
    source: '/category/best-practices',
    destination: '/stylus/best-practices/security',
    permanent: false,
  },
  {
    source: '/category/troubleshooting',
    destination: '/stylus/troubleshooting/common-issues',
    permanent: false,
  },
  {
    source: '/blog',
    destination: '/',
    permanent: false,
  },

  // A diagram master served as PNG; the site now ships it as SVG.
  {
    source: '/img/haw-transaction-lifecycle.png',
    destination: '/img/haw-transaction-lifecycle.svg',
    permanent: true,
  },

  // The pattern guide now lives in CONTRIBUTE.md and STYLE-GUIDE.md; the public contribution page links to both.
  {
    source: '/Offchain-pattern-guide',
    destination: '/contribute',
    permanent: true,
  },

  // Timeboost pages removed in 2026-10 (TW-1100). PGA replaced Timeboost; its pages explain the
  // sunset and how to withdraw auction-contract funds. Routes master published, so 308.
  {
    source: '/how-arbitrum-works/timeboost',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: true,
  },
  {
    source: '/how-arbitrum-works/timeboost/gentle-introduction',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: true,
  },
  {
    source: '/how-arbitrum-works/timeboost/how-to-use-timeboost',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: true,
  },
  {
    source: '/how-arbitrum-works/timeboost/timeboost-faq',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: true,
  },
  {
    source: '/how-arbitrum-works/timeboost/troubleshoot-timeboost',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: true,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/sequencer/timeboost',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: true,
  },

  // Legacy docs.arbitrum.io URLs
  {
    source: '/anytrust',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/anytrust/inside-anytrust',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/arb-specific-things',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/arbgas',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/arbitrum-essentials/oracles/overview-oracles',
    destination: '/oracles/overview-oracles',
    permanent: true,
  },
  {
    source: '/arbitrum-ethereum-differences',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/arbos',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/arbos_formats',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/arbos/common-precompiles',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/arbos/gas',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/arbos/gateways',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/arbos/geth',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/arbos/introduction',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/arbos/l1-gas-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/arbos/l1-l2-messaging',
    destination: '/how-arbitrum-works/deep-dives/l1-to-l2-messaging',
    permanent: false,
  },
  {
    source: '/arbos/l1-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/arbos/l1-to-l2-messaging',
    destination: '/how-arbitrum-works/deep-dives/l1-to-l2-messaging',
    permanent: false,
  },
  {
    source: '/arbos/l2-l1-messaging',
    destination: '/how-arbitrum-works/deep-dives/l2-to-l1-messaging',
    permanent: false,
  },
  {
    source: '/arbos/precompiles',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/arbsys',
    destination: '/arbitrum-essentials/precompiles#arbsys',
    permanent: false,
  },
  {
    source: '/assertion-tree',
    destination: '/how-arbitrum-works/deep-dives/assertions',
    permanent: false,
  },
  {
    source: '/asset-bridging',
    destination: '/how-arbitrum-works/deep-dives/token-bridging',
    permanent: false,
  },
  {
    source: '/avm_design',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/avm_specification',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/bold/bold-gentle-introduction',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/bold/concepts/bold-technical-deep-dive',
    destination: '/how-arbitrum-works/bold/bold-technical-deep-dive',
    permanent: false,
  },
  {
    source: '/bold/concepts/public-preview-expectations',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/bridge-tokens/concepts/usdc-concept',
    destination: '/arbitrum-bridge/usdc-arbitrum-one',
    permanent: false,
  },
  {
    source: '/bridging_assets',
    destination: '/how-arbitrum-works/deep-dives/token-bridging',
    permanent: false,
  },
  {
    source: '/build-arbitrum-dapps/cross-chain-messaging',
    destination: '/arbitrum-essentials/bridging/cross-chain-messaging',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/02-arbitrum-vs-ethereum',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/02-public-chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/block-numbers-and-time',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/block-numbers-and-time',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/comparison-overview',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/nonce-management',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/nonce-management',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/rpc-methods',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/rpc-methods',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/arbitrum-vs-ethereum/solidity-support',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/solidity-support',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/configure-token-gateway/custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/configure-token-gateway/generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/configure-token-gateway/standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/cross-chain-messaging',
    destination: '/arbitrum-essentials/bridging/cross-chain-messaging',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/custom-gas-token-chains',
    destination: '/arbitrum-essentials/bridging/custom-gas-token-chains',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/deposit/eth-and-messages',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/deposit/tokens',
    destination: '/arbitrum-essentials/bridging/deposit/tokens',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/l1-l3-teleportation',
    destination: '/arbitrum-essentials/bridging/l1-l3-teleportation',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/overview',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/withdraw/eth-and-messages',
    destination: '/arbitrum-essentials/bridging/withdraw/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/bridging/withdraw/tokens',
    destination: '/arbitrum-essentials/bridging/withdraw/tokens',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/cross-chain-messaging',
    destination: '/arbitrum-essentials/bridging/cross-chain-messaging',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/custom-gas-token-sdk',
    destination: '/arbitrum-essentials/bridging/custom-gas-token-chains',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/how-to-bridge-from-parent-chain',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/how-to-bridge-to-parent-chain',
    destination: '/arbitrum-essentials/bridging/withdraw/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/how-to-estimate-gas',
    destination: '/arbitrum-essentials/how-to-estimate-gas',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/how-to-get-l2block-on-l1',
    destination: '/arbitrum-essentials/how-to-get-l2block-on-l1',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/machine-payments-protocol',
    destination: '/arbitrum-essentials/machine-payments-protocol',
    permanent: true,
  },
  {
    source: '/build-decentralized-apps/nodeinterface/overview',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/nodeinterface/reference',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/oracles/how-to-use-oracles',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/oracles/overview',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/oracles/overview-oracles',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/oracles/reference',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/precompiles/01-overview',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/precompiles/02-reference',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/precompiles/overview',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/precompiles/reference',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/public-chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/quickstart-solidity-hardhat',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/chain-params',
    destination: '/arbitrum-essentials/reference/chain-params',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/contract-addresses',
    destination: '/arbitrum-essentials/reference/contract-addresses',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/debugging-tools',
    destination: '/arbitrum-essentials/reference/debugging-tools',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/development-frameworks',
    destination: '/arbitrum-essentials/reference/development-frameworks',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/mainnet-risks',
    destination: '/arbitrum-essentials/reference/mainnet-risks',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/monitoring-tools-block-explorers',
    destination: '/arbitrum-essentials/reference/monitoring-tools-block-explorers',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/node-providers',
    destination: '/arbitrum-essentials/reference/node-providers',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/rpc-methods',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/rpc-methods',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/useful-addresses',
    destination: '/arbitrum-essentials/reference/contract-addresses',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/reference/web3-libraries-tools',
    destination: '/arbitrum-essentials/reference/web3-libraries-tools',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/01-get-started',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/02-how-to-bridge-tokens-standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/02-token-bridge-ether',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/03-how-to-bridge-tokens-generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/04-how-to-bridge-tokens-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/01-get-started',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/02-how-to-bridge-tokens-standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/03-how-to-bridge-tokens-generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/04-how-to-bridge-tokens-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/get-started',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/how-to-bridge-tokens-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/how-to-bridge-tokens-generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/bridge-tokens-programmatically/how-to-bridge-tokens-standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/configure-token-bridging/setup-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/configure-token-bridging/setup-generic-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source:
      '/build-decentralized-apps/token-bridging/configure-token-bridging/setup-standard-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/deposit-tokens',
    destination: '/arbitrum-essentials/bridging/deposit/tokens',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/get-started',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/how-to-bridge-tokens-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/how-to-bridge-tokens-generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/how-to-bridge-tokens-standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/overview',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/token-bridge-erc20',
    destination: '/how-arbitrum-works/deep-dives/token-bridging',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/token-bridge-ether',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/token-bridging/withdraw-tokens',
    destination: '/arbitrum-essentials/bridging/withdraw/tokens',
    permanent: false,
  },
  {
    source: '/build-decentralized-apps/troubleshooting',
    destination: '/build-decentralized-apps/troubleshooting-building',
    permanent: false,
  },
  {
    source: '/censorship_resistance',
    destination: '/how-arbitrum-works/deep-dives/sequencer',
    permanent: false,
  },
  {
    source: '/contract_deployment',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/das/daserver-instructions',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/developer_quickstart',
    destination: '/get-started',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/gentle-introduction-bridge',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/how-to-bridge-tokens-custom-gateway',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/custom',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/how-to-bridge-tokens-custom-generic',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/how-to-bridge-tokens-generic-custom',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/generic-custom',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/how-to-bridge-tokens-overview',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/devs-how-tos/bridge-tokens/how-to-bridge-tokens-standard',
    destination: '/arbitrum-essentials/bridging/configure-token-gateway/standard',
    permanent: false,
  },
  {
    source: '/devs-how-tos/how-to-estimate-gas',
    destination: '/arbitrum-essentials/how-to-estimate-gas',
    permanent: false,
  },
  {
    source: '/devs-how-tos/how-to-use-oracles',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/devs-how-tos/public-chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/differences_overview',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/dispute_resolution',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/faqs/anytrust-vs-rollup',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/faqs/beta-status',
    destination: '/arbitrum-essentials/reference/mainnet-risks',
    permanent: false,
  },
  {
    source: '/faqs/faqs-index',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/faqs/gas-faqs',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/faqs/how-fees',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/faqs/misc-faqs',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/faqs/nodes-faqs',
    destination: '/run-a-node/faq',
    permanent: false,
  },
  {
    source: '/faqs/protocol-faqs',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/faqs/seq-or-val',
    destination: '/how-arbitrum-works/deep-dives/sequencer',
    permanent: false,
  },
  {
    source: '/faqs/the-merge',
    destination: '/get-started',
    permanent: false,
  },
  {
    source: '/faqs/tooling-faqs',
    destination: '/build-decentralized-apps/troubleshooting-building',
    permanent: false,
  },
  {
    source: '/faqs/what-if-dispute',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/faqs/x-chain-faqs',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/finality',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/for-devs/chain-params',
    destination: '/arbitrum-essentials/reference/chain-params',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/bridging',
    destination: '/arbitrum-essentials/bridging',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/differences-between-arbitrum-ethereum/block-numbers-and-time',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/block-numbers-and-time',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/differences-between-arbitrum-ethereum/oracles',
    destination: '/oracles',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/differences-between-arbitrum-ethereum/overview',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/differences-between-arbitrum-ethereum/rpc-methods',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/rpc-methods',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/differences-between-arbitrum-ethereum/solidity-support',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/solidity-support',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/fees',
    destination: '/arbitrum-essentials/how-to-estimate-gas',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/nodeinterface',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/oracles',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/precompiles',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/public-chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/token-bridge/token-bridge-erc20',
    destination: '/how-arbitrum-works/deep-dives/token-bridging',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/token-bridge/token-bridge-ether',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/token-bridge/token-bridge-overview',
    destination: '/arbitrum-essentials/bridging/overview',
    permanent: false,
  },
  {
    source: '/for-devs/concepts/token-bridging',
    destination: '/how-arbitrum-works/deep-dives/token-bridging',
    permanent: false,
  },
  {
    source: '/for-devs/contribute',
    destination: '/contribute',
    permanent: true,
  },
  {
    source: '/for-devs/cross-chain-messsaging',
    destination: '/arbitrum-essentials/bridging/cross-chain-messaging',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/chain-info',
    destination: '/chain-info',
    permanent: true,
  },
  {
    source: '/for-devs/dev-tools-and-resources/debugging-tools',
    destination: '/arbitrum-essentials/reference/debugging-tools',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/development-frameworks',
    destination: '/arbitrum-essentials/reference/development-frameworks',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/monitoring-tools-block-explorers',
    destination: '/arbitrum-essentials/reference/monitoring-tools-block-explorers',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/nodeinterface',
    destination: '/arbitrum-essentials/nodeinterface',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/oracles',
    destination: '/oracles/overview-oracles',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/overview',
    destination: '/arbitrum-essentials/reference/node-providers',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/precompiles',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/for-devs/dev-tools-and-resources/web3-libraries-tools',
    destination: '/arbitrum-essentials/reference/web3-libraries-tools',
    permanent: false,
  },
  {
    source: '/for-devs/gentle-introduction-dapps',
    destination: '/get-started/arbitrum-introduction',
    permanent: false,
  },
  {
    source: '/for-devs/oracles/api3',
    destination: '/oracles/api3/api3',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/chainlink',
    destination: '/oracles/chainlink/chainlink',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/chronicle',
    destination: '/oracles/chronicle/chronicle',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/DIA',
    destination: '/oracles/DIA/dia',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/ora',
    destination: '/oracles/ora/ora',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/oracles-content-map',
    destination: '/oracles',
    permanent: true,
  },
  // Section landing: the Quex oracle page was deleted (a1dda5040) and has no successor.
  {
    source: '/for-devs/oracles/quex',
    destination: '/oracles',
    permanent: false,
  },
  {
    source: '/for-devs/oracles/supra/supras-price-feed',
    destination: '/oracles/supra/use-supras-price-feed-oracle',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/supra/supras-vrf',
    destination: '/oracles/supra/use-supras-vrf',
    permanent: true,
  },
  {
    source: '/for-devs/oracles/trellor',
    destination: '/oracles/trellor/trellor',
    permanent: true,
  },
  {
    source: '/for-devs/quickstart-solidity-hardhat',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/for-devs/quickstart-solidity-remix',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/for-devs/third-party-docs/Circle/usdc-paymaster-quickstart',
    destination: '/third-party-docs/Circle/usdc-paymaster-quickstart',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Circle/usdc-quickstart-guide',
    destination: '/third-party-docs/Circle/usdc-quickstart-guide',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Codex',
    destination: '/third-party-docs/Codex/codex',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/contribute',
    destination: '/third-party-docs/contribute',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Covalent',
    destination: '/third-party-docs/Covalent/covalent',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Crossmint',
    destination: '/third-party-docs',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Envio',
    destination: '/third-party-docs/Envio/envio',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Flair',
    destination: '/third-party-docs/Flair/flair',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Gelato/gelato-vrf',
    destination: '/third-party-docs/Gelato/gelato-vrf',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/LayerZero',
    destination: '/third-party-docs/LayerZero/layerzero',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/MetaMask',
    destination: '/third-party-docs/MetaMask/metamask',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Moralis',
    destination: '/third-party-docs/Moralis/moralis',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/OKX',
    destination: '/third-party-docs/OKX/okx',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Openfort',
    destination: '/third-party-docs/Openfort/openfort',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Particle',
    destination: '/third-party-docs/Particle/particle',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/QuickNode/backfill-templates',
    destination: '/third-party-docs/QuickNode/backfill-templates',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Reactive',
    destination: '/third-party-docs/Reactive/reactive',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Reown',
    destination: '/third-party-docs/Reown/reown',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/TheGraph',
    destination: '/third-party-docs/TheGraph/thegraph',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Venly',
    destination: '/third-party-docs/Venly/venly',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Webacy',
    destination: '/third-party-docs/Webacy/webacy',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/Zerion',
    destination: '/third-party-docs/Zerion/zerion',
    permanent: true,
  },
  {
    source: '/for-devs/third-party-docs/ZeroDev/zero-dev',
    destination: '/third-party-docs/ZeroDev/zero-dev',
    permanent: true,
  },
  {
    source: '/for-devs/troubleshooting-building',
    destination: '/build-decentralized-apps/troubleshooting-building',
    permanent: true,
  },
  {
    source: '/for-devs/useful-addresses',
    destination: '/arbitrum-essentials/reference/contract-addresses',
    permanent: false,
  },
  {
    source: '/for-users/troubleshooting-users',
    destination: '/arbitrum-bridge/troubleshooting',
    permanent: false,
  },
  {
    source: '/fraud-proofs/challenge-manager',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/fraud-proofs/osp-assumptions',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/fraud-proofs/wasm-wavm',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/fraud-proofs/wavm-custom-opcodes',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/fraud-proofs/wavm-floats',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/fraud-proofs/wavm-modules',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/frontend_integration',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/get-started/get-started',
    destination: '/get-started',
    permanent: false,
  },
  {
    source: '/get-started/overview',
    destination: '/get-started',
    permanent: false,
  },
  {
    source: '/getting-started-devs',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/getting-started-users',
    destination: '/arbitrum-bridge/quickstart',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/a-gentle-introduction',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/anytrust-protocol',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/arbos/geth',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/arbos/introduction',
    destination: '/how-arbitrum-works/deep-dives/arbos',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/arbos/l1-l2-messaging',
    destination: '/how-arbitrum-works/deep-dives/l1-to-l2-messaging',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/arbos/l2-l1-messaging',
    destination: '/how-arbitrum-works/deep-dives/l2-to-l1-messaging',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/arbos/l2-to-l1-messaging',
    destination: '/how-arbitrum-works/deep-dives/l2-to-l1-messaging',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/assertion-tree',
    destination: '/how-arbitrum-works/deep-dives/assertions',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/bold/public-preview-expectations',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/data-availability',
    destination: '/run-a-node/data-availability',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/deep-dives/parent-chain-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees#parent-chain-gas-pricing',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/deep-dives/stf-gentle-intro',
    destination: '/how-arbitrum-works/deep-dives/stf',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/fees',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/finality',
    destination: '/how-arbitrum-works/deep-dives/finality',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/fraud-proofs/challenge-manager',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/fraud-proofs/osp-assumptions',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/fraud-proofs/wasm-to-wavm',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/fraud-proofs/wavm-custom-opcodes',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/gas-fees',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/geth-at-the-core',
    destination: '/how-arbitrum-works/deep-dives/stf',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/inside-anytrust',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/interactive-fraud-proofs',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/l1-gas-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/l1-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/l1-to-l2-messaging',
    destination: '/how-arbitrum-works/deep-dives/l1-to-l2-messaging',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/l2-to-l1-messaging',
    destination: '/how-arbitrum-works/deep-dives/l2-to-l1-messaging',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/nitro-vs-classic',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/optimistic-rollup',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  // Section landing: the "How it works overview" index page was never merged or ported.
  {
    source: '/how-arbitrum-works/overview',
    destination: '/how-arbitrum-works',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/reference/parent-chain-pricing',
    destination: '/how-arbitrum-works/deep-dives/gas-and-fees#parent-chain-gas-pricing',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/separating-execution-from-proving',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/sequencer',
    destination: '/how-arbitrum-works/deep-dives/sequencer',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/arbos',
    destination: '/how-arbitrum-works/deep-dives/arbos',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/ethereum-vs-arbitrum',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/modified-geth-on-arbitrum',
    destination: '/how-arbitrum-works/reference/geth',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/stf-gentle-intro',
    destination: '/how-arbitrum-works/deep-dives/stf',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/stf-inputs',
    destination: '/how-arbitrum-works/reference/stf-inputs',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/state-transition-function/stylus-execution-path',
    destination: '/how-arbitrum-works/deep-dives/arbos#stylus-specific-differences',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/token-bridging/eth-bridging',
    destination: '/arbitrum-essentials/bridging/deposit/eth-and-messages',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/transaction-lifecycle',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/tx-lifecycle',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/validation-and-proving',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/validation-and-proving/proving-and-challenges',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/validation-and-proving/rollup-protocol',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/validation-and-proving/validation-and-proving',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/how-arbitrum-works/why-nitro',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/inside_arbitrum',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/inside-anytrust',
    destination: '/how-arbitrum-works/deep-dives/anytrust-protocol',
    permanent: false,
  },
  {
    source: '/inside-arbitrum-nitro',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/installation',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/intro',
    destination: '/get-started/arbitrum-introduction',
    permanent: false,
  },
  {
    source: '/intro/glossary',
    destination: '/glossary',
    permanent: true,
  },
  {
    source: '/l1_l2_messages',
    destination: '/how-arbitrum-works/deep-dives/l1-to-l2-messaging',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/02-configure-your-chain/common/validation-and-security/config-smart-contract-size-limit',
    destination: '/launch-arbitrum-chain/chain-config/execution/smart-contract-size-limit',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/a-gentle-introduction',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/aep-license',
    destination: '/launch-arbitrum-chain/overview/license',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-chain-quickstart',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-chain-sdk-introduction',
    destination: '/launch-arbitrum-chain/quickstart/sdk-introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-node-runners/enale-post-4blobs',
    destination: '/launch-arbitrum-chain/chain-config/batch-poster/enable-4844-blobs',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-node-runners/high-availability-sequencer-docs',
    destination: '/launch-arbitrum-chain/run-a-node/high-availability-sequencer',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-node-runners/run-batch-poster',
    destination: '/launch-arbitrum-chain/run-a-node/batch-poster',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/arbitrum-node-runners/run-split-validator-node',
    destination: '/launch-arbitrum-chain/run-a-node/split-validator-node',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/bold-adoption-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/core/arbos',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/core/da-api-guide',
    destination: '/launch-arbitrum-chain/extend-the-protocol/da-api-guide',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/core/precompiles',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/core/stf',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/costs/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/validation/chain-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-config/validation/compliance-filtering',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/compliance-filtering',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/chain-configuration/sequencer/sequencer-timing-adjustments',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/sequencer-timing-adjustments',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/concepts/custom-gas-token-sdk',
    destination: '/arbitrum-essentials/bridging/custom-gas-token-chains',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/concepts/public-preview-expectations',
    destination: '/launch-arbitrum-chain/overview/public-preview',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/aep-fee-router/aep-fee-router-introduction',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-overview',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/aep-fee-router/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/aep-fee-router/reporting-on-fees',
    destination: '/launch-arbitrum-chain/chain-config/costs/reporting-on-fees',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/aep-fee-router/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/bold',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/bold-adoption-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/configure-aep-fee-routing/aep-fee-router-introduction',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-overview',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/configure-aep-fee-routing/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/configure-aep-fee-routing/reporting-on-fees',
    destination: '/launch-arbitrum-chain/chain-config/costs/reporting-on-fees',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/configure-aep-fee-routing/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/da-api-integration-guide',
    destination: '/launch-arbitrum-chain/extend-the-protocol/da-api-guide',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/fast-withdrawals',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced-configurations/layer-leap',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced/compliance-filtering',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/compliance-filtering',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/advanced/config-sequencer-timing-adjustments',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/sequencer-timing-adjustments',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced/da-api-integration-guide',
    destination: '/launch-arbitrum-chain/extend-the-protocol/da-api-guide',
    permanent: false,
  },
  // Section landing: the Layer Leap page was removed (44ef561bf) and has no successor.
  {
    source: '/launch-arbitrum-chain/configure-your-chain/advanced/layer-leap',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/arbitrum-chain-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common-configurations/arbos-upgrade',
    destination: '/launch-arbitrum-chain/operate/arbos-upgrade',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/batch-posting-assertion-control',
    destination: '/launch-arbitrum-chain/chain-config/validation/assertion-control',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/bold-adoption-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/customizable-challenge-period',
    destination: '/launch-arbitrum-chain/chain-config/validation/challenge-period',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/enable-post-4844-blobs',
    destination: '/launch-arbitrum-chain/chain-config/batch-poster/enable-4844-blobs',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common-configurations/fee-management',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/gas-optimization-tools',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-optimization',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/stake-and-validator-configurations',
    destination: '/launch-arbitrum-chain/chain-config/validation/bond-and-validator',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/timeboost-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/use-a-custom-gas-token-anytrust',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-anytrust',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common-configurations/use-a-custom-gas-token-rollup',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/additional-configuration-parameters',
    destination: '/launch-arbitrum-chain/chain-config/additional-configuration-parameters',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/aep-fees/aep-fee-router-introduction',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-overview',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/aep-fees/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/aep-fees/reporting-on-fees',
    destination: '/launch-arbitrum-chain/chain-config/costs/reporting-on-fees',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/aep-fees/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/config-data-availability',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/config-data-availability',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/configure-dac',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/configure-dac',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/dac-configuration-defaults',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-configuration-defaults',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/dac-das-operations',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-das-operations',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/das-rpc-method-reference',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/das-rpc-method-reference',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/deploy-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-das',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/deploy-mirror-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-mirror-das',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/data-availability/data-availability-committees/get-started',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/fees/fee-management',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/gas/configure-native-mint-burn-gas-token',
    destination: '/launch-arbitrum-chain/chain-config/costs/configure-native-mint-burn',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/gas/dynamic-pricing-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/costs/dynamic-pricing',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/gas/gas-optimization-tools',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-optimization',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/gas/use-a-custom-gas-token-anytrust',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-anytrust',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/gas/use-a-custom-gas-token-rollup',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/mev/timeboost-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/configure-your-chain/common/ux/fast-withdrawals',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/arbitrum-chain-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/arbos-upgrade',
    destination: '/launch-arbitrum-chain/operate/arbos-upgrade',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/batch-poster-fee-tuning',
    destination: '/launch-arbitrum-chain/chain-config/batch-poster/fee-tuning',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/batch-posting-assertion-control',
    destination: '/launch-arbitrum-chain/chain-config/validation/assertion-control',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/bold-adoption-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/config-smart-contract-size-limit',
    destination: '/launch-arbitrum-chain/chain-config/execution/smart-contract-size-limit',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/customizable-challenge-period',
    destination: '/launch-arbitrum-chain/chain-config/validation/challenge-period',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/enable-post-4844-blobs',
    destination: '/launch-arbitrum-chain/chain-config/batch-poster/enable-4844-blobs',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/configure-your-chain/common/validation-and-security/stake-and-validator-configurations',
    destination: '/launch-arbitrum-chain/chain-config/validation/bond-and-validator',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/customize-your-chain/customize-arbos',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/customize-your-chain/customize-precompile',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/customize-your-chain/customize-stf',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/canonical-factory-contracts',
    destination: '/launch-arbitrum-chain/deploy/canonical-factory-contracts',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/customize-deployment-configuration',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/deploy-your-first-rollup',
    destination: '/launch-arbitrum-chain/quickstart/l3-rollup-from-scratch',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/deploying-an-arbitrum-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/deploying-rollup-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/deploying-token-bridge',
    destination: '/launch-arbitrum-chain/deploy/token-bridge',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/monitoring-tools-and-considerations',
    destination: '/launch-arbitrum-chain/operate/monitoring',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/run-l3-rollup-from-scratch',
    destination: '/launch-arbitrum-chain/quickstart/l3-rollup-from-scratch',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/deploy-an-arbitrum-chain/run-l3-rollup-testnet-infrastructure',
    destination: '/launch-arbitrum-chain/quickstart/l3-rollup-testnet',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/deploy-an-arbitrum-chain/run-testnet-infrastructure-first-rollup',
    destination: '/launch-arbitrum-chain/quickstart/l3-rollup-testnet',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/ecosystem-support/add-arbitrum-chain-to-bridge-ui',
    destination: '/launch-arbitrum-chain/integrations/bridge-ui',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/faq-troubleshooting/troubleshooting-building-arbitrum-chain',
    destination: '/launch-arbitrum-chain/overview/faq',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/choose-arbos-version',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/choose-chain-precompiles',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/choose-custom-behavior',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/choose-custom-delay-inbox-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/precompiles',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/advanced/sequencer-timing-adjustments',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/sequencer-timing-adjustments',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/configure-aep/configure-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/configure-aep/configure-aep/fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/data-availability/choose-alt-da',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/config-data-availability',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/data-availability/choose-anytrust',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/config-data-availability',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/data-availability/choose-rollup',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/config-data-availability',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/gas-and-fees/choose-custom-gas-token',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/gas-and-fees/choose-fee-rebates',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/gas-and-fees/choose-native-eth',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/gas-and-fees/choose-native-mint-burn',
    destination: '/launch-arbitrum-chain/chain-config/costs/configure-native-mint-burn',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/mev/choose-timeboost',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/mev/choose-timeboostburn',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/ux/choose-fast-withdrawals',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/features/common/validation-and-security/choose-bold',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/features/common/validation-and-security/choose-challenge-period',
    destination: '/launch-arbitrum-chain/chain-config/validation/challenge-period',
    permanent: false,
  },
  {
    source:
      '/launch-arbitrum-chain/features/common/validation-and-security/choose-permissioned-validators',
    destination: '/launch-arbitrum-chain/chain-config/validation/bond-and-validator',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/how-tos/arbitrum-chain-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/how-tos/arbitrum-chain-sdk-preparing-node-config',
    destination: '/launch-arbitrum-chain/deploy/configure-node',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/how-tos/customize-deployment-configuration',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/introduction',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/guidance/batch-poster-troubleshooting',
    destination: '/launch-arbitrum-chain/operate/batch-poster-troubleshooting',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/guidance/key-rotation',
    destination: '/launch-arbitrum-chain/operate/key-rotation',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/guidance/post-launch-contract-deployments',
    destination: '/launch-arbitrum-chain/operate/post-launch-deployments',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/guidance/state-growth',
    destination: '/launch-arbitrum-chain/operate/state-growth',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/guidance/state-size-limit',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-target',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/monitoring-tools-and-considerations',
    destination: '/launch-arbitrum-chain/operate/monitoring',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/ownership-structure-access-control',
    destination: '/launch-arbitrum-chain/operate/ownership-and-access',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/maintain-your-chain/upgrade-to-bold',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/migrate-between-raases',
    destination: '/launch-arbitrum-chain/migrate/between-raases',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/migrate-from-another-stack',
    destination: '/launch-arbitrum-chain/migrate/from-another-stack',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/operate/gas-target',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-target',
    permanent: false,
  },
  // Docusaurus modal pages that still get inbound links. Other partial routes get no redirect
  // (INTERNALS.md#removed-at-the-migration).
  {
    source: '/launch-arbitrum-chain/partials/config-data-posting-costs',
    destination: '/launch-arbitrum-chain/chain-config/costs/parent-chain-data-fee-pricing',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/partials/config-data-posting-costs/how-to-choose',
    destination: '/launch-arbitrum-chain/chain-config/costs/parent-chain-data-fee-pricing',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/partials/config-force-inclusion',
    destination: '/how-arbitrum-works/deep-dives/forced-transactions',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/partials/config-l1-challenge-period',
    destination: '/launch-arbitrum-chain/chain-config/validation/challenge-period',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/partials/config-other-language-support',
    destination: '/stylus/gentle-introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/protocol-hacks/arbos',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/protocol-hacks/da-api-guide',
    destination: '/launch-arbitrum-chain/extend-the-protocol/da-api-guide',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/protocol-hacks/precompiles',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/protocol-hacks/stf',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/reference/additional-configuration-parameters',
    destination: '/launch-arbitrum-chain/chain-config/additional-configuration-parameters',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/reference/arbitrum-chain-configuration-parameters',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/third-party-integrations/bridged-usdc-standard',
    destination: '/launch-arbitrum-chain/integrations/bridged-usdc',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/third-party-integrations/third-party-providers',
    destination: '/launch-arbitrum-chain/integrations/infrastructure-providers',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/timeboost-for-arbitrum-chains',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/pga',
    permanent: false,
  },
  {
    source: '/launch-arbitrum-chain/what-is-arbitrum-orbit',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/a-gentle-introduction',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/aep-fee-router-introduction',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-overview',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/aep-license',
    destination: '/launch-arbitrum-chain/overview/license',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/aeplicense',
    destination: '/launch-arbitrum-chain/overview/license',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/bold-adoption-for-orbit-chains',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  // Section landing: the AnyTrust keyset generation page was archived (0bb041a91) and never ported.
  {
    source: '/launch-orbit-chain/concepts/anytrust-orbit-chain-keyset-generation',
    destination: '/launch-arbitrum-chain/chain-config/data-availability',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/concepts/chain-ownership',
    destination: '/launch-arbitrum-chain/operate/ownership-and-access',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/concepts/custom-gas-token-sdk',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/concepts/public-preview-expectations',
    destination: '/launch-arbitrum-chain/overview/public-preview',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/advanced-configurations/aep-fee-router/aep-fee-router-introduction',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-overview',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/advanced-configurations/aep-fee-router/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/advanced-configurations/aep-fee-router/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/advanced-configurations/bold',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/advanced-configurations/fast-withdrawals',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/advanced-configurations/layer-leap',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/arbos-configuration',
    destination: '/launch-arbitrum-chain/operate/arbos-upgrade',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/arbos-upgrade',
    destination: '/launch-arbitrum-chain/operate/arbos-upgrade',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/common-configurations/batch-posting-assertion-control',
    destination: '/launch-arbitrum-chain/chain-config/validation/assertion-control',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/common-configurations/customizable-challenge-period',
    destination: '/launch-arbitrum-chain/chain-config/validation/challenge-period',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/customizing-anytrust',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-anytrust',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/fee-management',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/gas-optimization-tools',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-optimization',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/per-batch-gas-cost',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/common-configurations/stake-and-validator-configurations',
    destination: '/launch-arbitrum-chain/chain-config/validation/bond-and-validator',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/configure-your-chain/common-configurations/use-a-custom-gas-token',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/common-configurations/use-a-custom-gas-token-anytrust',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-anytrust',
    permanent: false,
  },
  {
    source:
      '/launch-orbit-chain/configure-your-chain/common-configurations/use-a-custom-gas-token-rollup',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/customize-your-chain/customize-arbos',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/customize-your-chain/customize-precompile',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/customize-your-chain/customize-stf',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/canonical-factory-contracts',
    destination: '/launch-arbitrum-chain/deploy/canonical-factory-contracts',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/configuring-orbit-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/deploying-anytrust-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/deploying-custom-gas-token-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/deploying-rollup-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/deploying-token-bridge',
    destination: '/launch-arbitrum-chain/deploy/token-bridge',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/deploy-an-orbit-chain/monitoring-tools-and-considerations',
    destination: '/launch-arbitrum-chain/operate/monitoring',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/ecosystem-support/add-orbit-chain-to-bridge-ui',
    destination: '/launch-arbitrum-chain/integrations/bridge-ui',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/ecosystem-support/get-listed-orbit-platforms',
    destination: '/chain-info',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/ecosystem-support/orbit-portal',
    destination: '/chain-info',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/faq-troubleshooting/troubleshooting-building-orbit',
    destination: '/launch-arbitrum-chain/overview/faq',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/add-orbit-chain-to-bridge-ui',
    destination: '/launch-arbitrum-chain/integrations/bridge-ui',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/arbos-upgrade',
    destination: '/launch-arbitrum-chain/operate/arbos-upgrade',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/calculate-aep-fees',
    destination: 'https://docs.arbitrum.foundation/calculate-aep-fees',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/customize-arbos',
    destination: '/launch-arbitrum-chain/extend-the-protocol/arbos',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/customize-deployment-configuration',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/customize-precompile',
    destination: '/launch-arbitrum-chain/extend-the-protocol/precompiles',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/customize-stf',
    destination: '/launch-arbitrum-chain/extend-the-protocol/stf',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/fast-withdrawals',
    destination: '/launch-arbitrum-chain/chain-config/validation/fast-withdrawals',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/how-to-configure-your-chain',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/manage-fee-collectors',
    destination: '/launch-arbitrum-chain/chain-config/costs/fee-management',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-chain-finality',
    destination: '/launch-arbitrum-chain/chain-config/sequencer/chain-finality',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-managing-gas-speed-limit',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-target',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-managing-state-growth',
    destination: '/launch-arbitrum-chain/operate/state-growth',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-configuring-orbit-chain',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-deploying-anytrust-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-deploying-custom-gas-token-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-deploying-rollup-chain',
    destination: '/launch-arbitrum-chain/deploy/deploy-chain',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-deploying-token-bridge',
    destination: '/launch-arbitrum-chain/deploy/token-bridge',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/orbit-sdk-preparing-node-config',
    destination: '/launch-arbitrum-chain/deploy/configure-node',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/set-up-aep-fee-router',
    destination: '/launch-arbitrum-chain/chain-config/costs/aep-router-contracts',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/usdc-standard-bridge',
    destination: '/launch-arbitrum-chain/integrations/bridged-usdc',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/how-tos/use-a-custom-gas-token',
    destination: '/launch-arbitrum-chain/chain-config/costs/custom-gas-token-rollup',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/infra-options-orbit-chains',
    destination: '/launch-arbitrum-chain/integrations/infrastructure-providers',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/bridging',
    destination: '/launch-arbitrum-chain/integrations/bridge-ui',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/guidance/post-launch-contract-deployments',
    destination: '/launch-arbitrum-chain/operate/post-launch-deployments',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/guidance/state-growth',
    destination: '/launch-arbitrum-chain/operate/state-growth',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/guidance/state-size-limit',
    destination: '/launch-arbitrum-chain/chain-config/costs/gas-target',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/monitoring',
    destination: '/launch-arbitrum-chain/operate/monitoring',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/ownership-structure-access-control',
    destination: '/launch-arbitrum-chain/operate/ownership-and-access',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/maintain-your-chain/upgrade-to-bold',
    destination: '/launch-arbitrum-chain/chain-config/validation/bold',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-gentle-introduction',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-license',
    destination: '/launch-arbitrum-chain/overview/license',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-node-runners/orbit-node-providers',
    destination: '/chain-info',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-quickstart',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-sdk-introduction',
    destination: '/launch-arbitrum-chain/quickstart/sdk-introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/orbit-supported-parent-chains',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/additional-configuration-parameters',
    destination: '/launch-arbitrum-chain/chain-config/additional-configuration-parameters',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/command-line-options',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/how-tos/orbit-managing-state-growth',
    destination: '/launch-arbitrum-chain/operate/state-growth',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/monitoring-tools-and-considerations',
    destination: '/launch-arbitrum-chain/operate/monitoring',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/orbit-batch-poster-configuration',
    destination: '/launch-arbitrum-chain/chain-config/validation/assertion-control',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/reference/orbit-configuration-parameters',
    destination: '/launch-arbitrum-chain/chain-config/additional-configuration-parameters',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/start-your-journey',
    destination: '/launch-arbitrum-chain/overview/introduction',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/third-party-integrations/bridged-usdc-standard',
    destination: '/launch-arbitrum-chain/integrations/bridged-usdc',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/third-party-integrations/integrations',
    destination: '/launch-arbitrum-chain/integrations/infrastructure-providers',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/third-party-integrations/third-party-providers',
    destination: '/launch-arbitrum-chain/integrations/infrastructure-providers',
    permanent: false,
  },
  {
    source: '/launch-orbit-chain/troubleshooting-building-orbit',
    destination: '/launch-arbitrum-chain/overview/faq',
    permanent: false,
  },
  {
    source: '/learn-more',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/learn-more/contribute',
    destination: '/contribute',
    permanent: false,
  },
  {
    source: '/learn-more/faq',
    destination: '/get-started/faq',
    permanent: true,
  },
  {
    source: '/learn-more/glossary',
    destination: '/glossary',
    permanent: false,
  },
  {
    source: '/learnmore/faq',
    destination: '/get-started/faq',
    permanent: false,
  },
  {
    source: '/mainnet',
    destination: '/arbitrum-essentials/reference/mainnet-risks',
    permanent: false,
  },
  {
    source: '/mainnet-beta',
    destination: '/arbitrum-essentials/reference/mainnet-risks',
    permanent: false,
  },
  {
    source: '/mainnet-risks',
    destination: '/arbitrum-essentials/reference/mainnet-risks',
    permanent: false,
  },
  {
    source: '/migration/dapp-migration',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/migration/state-migration',
    destination: '/run-a-node/nitro/migrate-state-and-history-from-classic',
    permanent: false,
  },
  {
    source: '/node_providers',
    destination: '/arbitrum-essentials/reference/node-providers',
    permanent: false,
  },
  {
    source: '/node-running/build-nitro-locally',
    destination: '/run-a-node/nitro/build-nitro-locally',
    permanent: false,
  },
  {
    source: '/node-running/command-line-options',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/node-running/faq',
    destination: '/run-a-node/faq',
    permanent: true,
  },
  {
    source: '/node-running/gentle-introduction-run-node',
    destination: '/run-a-node/overview',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/build-nitro-locally',
    destination: '/run-a-node/nitro/build-nitro-locally',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/data-availability-committee/configure-the-dac-in-your-chain',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/configure-dac',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/data-availability-committee/deploy-a-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-das',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/data-availability-committee/deploy-a-mirror-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-mirror-das',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/data-availability-committee/get-started',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/data-availability-committee/introduction',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/local-dev-node',
    destination: '/run-a-node/run-local-full-chain-simulation',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/migrate-state-and-history-from-classic',
    destination: '/run-a-node/nitro/migrate-state-and-history-from-classic',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/read-sequencer-feed',
    destination: '/run-a-node/sequencer/read-sequencer-feed',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-classic-node',
    destination: '/run-a-node/more-types/run-classic-node',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-daserver',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-feed-relay',
    destination: '/run-a-node/run-feed-relay',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-full-node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-sequencer-coordinator-manager',
    destination: '/run-a-node/sequencer/run-sequencer-coordination-manager',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-a-validator',
    destination: '/run-a-node/more-types/run-validator-node',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-an-archive-node',
    destination: '/run-a-node/more-types/run-archive-node',
    permanent: false,
  },
  {
    source: '/node-running/how-tos/running-an-orbit-node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/node-running/local-dev-node',
    destination: '/run-a-node/run-local-full-chain-simulation',
    permanent: false,
  },
  {
    source: '/node-running/node-providers',
    destination: '/arbitrum-essentials/reference/node-providers',
    permanent: false,
  },
  // Section landing: the node-running content map was removed (8ec849c07); /run-a-node replaced it.
  {
    source: '/node-running/node-running-content-map',
    destination: '/run-a-node',
    permanent: false,
  },
  {
    source: '/node-running/quickstart-running-a-node',
    destination: '/run-a-node/overview',
    permanent: false,
  },
  {
    source: '/node-running/read-sequencer-feed',
    destination: '/run-a-node/sequencer/read-sequencer-feed',
    permanent: false,
  },
  {
    source: '/node-running/reference/arbos-software-releases/arbos11',
    destination: '/run-a-node/arbos-releases/arbos11',
    permanent: false,
  },
  {
    source: '/node-running/reference/arbos-software-releases/arbos20',
    destination: '/run-a-node/arbos-releases/arbos20',
    permanent: false,
  },
  {
    source: '/node-running/reference/arbos-software-releases/overview',
    destination: '/run-a-node/arbos-releases/overview',
    permanent: false,
  },
  {
    source: '/node-running/reference/ethereum-beacon-rpc-providers',
    destination: '/run-a-node/l1-ethereum-beacon-chain-rpc-providers',
    permanent: false,
  },
  {
    source: '/node-running/reference/software-releases',
    destination: '/run-a-node/arbos-releases/overview',
    permanent: false,
  },
  {
    source: '/node-running/running-a-classic-node',
    destination: '/run-a-node/more-types/run-classic-node',
    permanent: false,
  },
  {
    source: '/node-running/running-a-feed-relay',
    destination: '/run-a-node/run-feed-relay',
    permanent: false,
  },
  {
    source: '/node-running/running-a-node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/node-running/running-a-validator',
    destination: '/run-a-node/more-types/run-validator-node',
    permanent: false,
  },
  {
    source: '/node-running/running-an-archive-node',
    destination: '/run-a-node/more-types/run-archive-node',
    permanent: false,
  },
  // Section landing: upstream's "Sequencer" navigation page was never ported. Retarget when it is.
  {
    source: '/node-running/sequencer-content-map',
    destination: '/run-a-node',
    permanent: true,
  },
  {
    source: '/node-running/troubleshooting-running-nodes',
    destination: '/run-a-node/troubleshooting',
    permanent: false,
  },
  {
    source: '/notices/arbos-50',
    destination: '/notices/arbos51-upgrade-notice',
    permanent: false,
  },
  {
    source: '/notices/arbos-fusaka',
    destination: '/notices/fusaka-upgrade-notice',
    permanent: false,
  },
  {
    source: '/notices/arbos51-arbsepolia-upgrade-notice',
    destination: '/notices/arbos51-upgrade-notice',
    permanent: false,
  },
  // Section landing: the ArbOS 60 notice was removed (942780058) and has no successor.
  {
    source: '/notices/arbos60-upgrade-notice',
    destination: '/notices',
    permanent: false,
  },
  {
    source: '/notices/glamsterdam-sepolia-notice',
    destination: '/notices',
    permanent: true,
  },
  {
    source: '/precompiles',
    destination: '/arbitrum-essentials/precompiles',
    permanent: false,
  },
  {
    source: '/proving/challenge-manager',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/proving/osp-assumptions',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/proving/wasm-to-wavm',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/proving/wavm-custom-opcodes',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/proving/wavm-floats',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/proving/wavm-modules',
    destination: '/how-arbitrum-works/bold/gentle-introduction',
    permanent: false,
  },
  {
    source: '/public_chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/public_nitro_devnet',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/public_nitro_testnet',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/public_testnet',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/public-chains',
    destination: '/arbitrum-essentials/public-chains',
    permanent: false,
  },
  {
    source: '/quickstart',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/rollup_basics',
    destination: '/get-started/arbitrum-introduction',
    permanent: false,
  },
  {
    source: '/rollup_protocol',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node',
    destination: '/run-a-node',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos11',
    destination: '/run-a-node/arbos-releases/arbos11',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos20',
    destination: '/run-a-node/arbos-releases/arbos20',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos30',
    destination: '/run-a-node/arbos-releases/arbos32',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos31',
    destination: '/run-a-node/arbos-releases/arbos32',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos32',
    destination: '/run-a-node/arbos-releases/arbos32',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos40',
    destination: '/run-a-node/arbos-releases/arbos40',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos50',
    destination: '/run-a-node/arbos-releases/arbos51',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos51',
    destination: '/run-a-node/arbos-releases/arbos51',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/arbos61',
    destination: '/run-a-node/arbos-releases/arbos61',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/arbos-releases/overview',
    destination: '/run-a-node/arbos-releases/overview',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/assign-node-roles',
    destination: '/run-a-node/assign-node-roles',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/beacon-nodes-historical-blobs',
    destination: '/run-a-node/beacon-nodes-historical-blobs',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/data-availability',
    destination: '/run-a-node/data-availability',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/data-availability-committees/configure-dac',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/configure-dac',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/data-availability-committees/deploy-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-das',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/data-availability-committees/deploy-mirror-das',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/deploy-mirror-das',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/data-availability-committees/get-started',
    destination: '/launch-arbitrum-chain/chain-config/data-availability/dac-get-started',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/how-to-use-timeboost',
    destination: '/how-arbitrum-works/priority-gas-auction/pga',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/l1-ethereum-beacon-chain-rpc-providers',
    destination: '/run-a-node/l1-ethereum-beacon-chain-rpc-providers',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/more-types/run-archive-node',
    destination: '/run-a-node/more-types/run-archive-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/more-types/run-classic-node',
    destination: '/run-a-node/more-types/run-classic-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/more-types/run-split-validator-node',
    destination: '/launch-arbitrum-chain/run-a-node/split-validator-node',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/more-types/run-validator-node',
    destination: '/run-a-node/more-types/run-validator-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/more-types/split-validator-node',
    destination: '/launch-arbitrum-chain/run-a-node/split-validator-node',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/nitro-support-policy',
    destination: '/run-a-node/nitro-support-policy',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/build-nitro-locally',
    destination: '/run-a-node/nitro/build-nitro-locally',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/cli-flags-reference',
    destination: '/run-a-node/nitro/cli-flags-reference',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/configuration-system',
    destination: '/run-a-node/nitro/configuration-system',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/da-tools-reference',
    destination: '/run-a-node/nitro/da-tools-reference',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/docker-and-cli-binaries',
    destination: '/run-a-node/nitro/docker-and-cli-binaries',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/how-to-convert-databases-from-leveldb-to-pebble',
    destination: '/run-a-node/nitro/how-to-convert-databases-from-leveldb-to-pebble',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/migrate-state-and-history-from-classic',
    destination: '/run-a-node/nitro/migrate-state-and-history-from-classic',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/nitro/nitro-database-snapshots',
    destination: '/run-a-node/nitro/nitro-database-snapshots',
    permanent: true,
  },
  // Section landing: the Nitro memory management page was a stub, removed in 37fe5f339.
  {
    source: '/run-arbitrum-node/nitro/nitro-memory-management',
    destination: '/run-a-node/nitro',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/nitro/node-tuning-and-monitoring',
    destination: '/run-a-node/nitro/node-tuning',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/node-types',
    destination: '/run-a-node/overview',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/overview',
    destination: '/run-a-node/overview',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/quickstart',
    destination: '/run-a-node/overview',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/read-sequencer-feed',
    destination: '/run-a-node/sequencer/read-sequencer-feed',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/run-feed-relay',
    destination: '/run-a-node/run-feed-relay',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/run-full-node',
    destination: '/run-a-node/run-full-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/run-local-dev-node',
    destination: '/run-a-node/run-local-full-chain-simulation',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/run-local-full-chain-simulation',
    destination: '/run-a-node/run-local-full-chain-simulation',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/run-nitro-dev-node',
    destination: '/run-a-node/run-nitro-dev-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/sequencer/high-availability-sequencer-docs',
    destination: '/launch-arbitrum-chain/run-a-node/high-availability-sequencer',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/sequencer/read-sequencer-feed',
    destination: '/run-a-node/sequencer/read-sequencer-feed',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/sequencer/run-feed-relay',
    destination: '/run-a-node/run-feed-relay',
    permanent: false,
  },
  {
    source: '/run-arbitrum-node/sequencer/run-sequencer-coordination-manager',
    destination: '/run-a-node/sequencer/run-sequencer-coordination-manager',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/sequencer/run-sequencer-node',
    destination: '/run-a-node/sequencer/run-sequencer-node',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/start-here',
    destination: '/run-a-node/start-here',
    permanent: true,
  },
  {
    source: '/run-arbitrum-node/troubleshooting',
    destination: '/run-a-node/troubleshooting',
    permanent: true,
  },
  {
    source: '/running_goerli_nitro_node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/running_nitro_node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/running_node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/running_rinkeby_nitro_node',
    destination: '/run-a-node/run-full-node',
    permanent: false,
  },
  {
    source: '/security_considerations',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/sequencer',
    destination: '/how-arbitrum-works/deep-dives/sequencer',
    permanent: false,
  },
  {
    source: '/solidity_support',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/solidity-support',
    permanent: false,
  },
  {
    source: '/solidity-support',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/solidity-support',
    permanent: false,
  },
  {
    source: '/special_features',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/comparison-overview',
    permanent: false,
  },
  {
    source: '/stylus-by-example/abi_decode',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/abi_decode',
    permanent: false,
  },
  {
    source: '/stylus-by-example/abi_encode',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/abi_encode',
    permanent: false,
  },
  {
    source: '/stylus-by-example/applications/erc20',
    destination: '/stylus/stylus-by-example/applications/erc20',
    permanent: true,
  },
  {
    source: '/stylus-by-example/applications/erc721',
    destination: '/stylus/stylus-by-example/applications/erc721',
    permanent: true,
  },
  {
    source: '/stylus-by-example/applications/multi_call',
    destination: '/stylus/stylus-by-example/applications/multi_call',
    permanent: true,
  },
  {
    source: '/stylus-by-example/applications/vending_machine',
    destination: '/stylus/stylus-by-example/applications/vending_machine',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/abi_decode',
    destination: '/stylus/stylus-by-example/basic_examples/abi_decode',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/abi_encode',
    destination: '/stylus/stylus-by-example/basic_examples/abi_encode',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/bytes_in_bytes_out',
    destination: '/stylus/stylus-by-example/basic_examples/bytes_in_bytes_out',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/constants',
    destination: '/stylus/stylus-by-example/basic_examples/constants',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/errors',
    destination: '/stylus/stylus-by-example/basic_examples/errors',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/events',
    destination: '/stylus/stylus-by-example/basic_examples/events',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/function',
    destination: '/stylus/stylus-by-example/basic_examples/function',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/function_selector',
    destination: '/stylus/stylus-by-example/basic_examples/function_selector',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/hashing',
    destination: '/stylus/stylus-by-example/basic_examples/hashing',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/hello_world',
    destination: '/stylus/stylus-by-example/basic_examples/hello_world',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/inheritance',
    destination: '/stylus/stylus-by-example/basic_examples/inheritance',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/primitive_data_types',
    destination: '/stylus/stylus-by-example/basic_examples/primitive_data_types',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/sending_ether',
    destination: '/stylus/stylus-by-example/basic_examples/sending_ether',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/variables',
    destination: '/stylus/stylus-by-example/basic_examples/variables',
    permanent: true,
  },
  {
    source: '/stylus-by-example/basic_examples/vm_affordances',
    destination: '/stylus/stylus-by-example/basic_examples/vm_affordances',
    permanent: true,
  },
  {
    source: '/stylus-by-example/bytes_in_bytes_out',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/applications',
    permanent: false,
  },
  {
    source: '/stylus-by-example/errors',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/errors',
    permanent: false,
  },
  {
    source: '/stylus-by-example/events',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/events',
    permanent: false,
  },
  {
    source: '/stylus-by-example/function',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/function',
    permanent: false,
  },
  {
    source: '/stylus-by-example/function_selector',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/applications',
    permanent: false,
  },
  {
    source: '/stylus-by-example/hashing',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/applications',
    permanent: false,
  },
  {
    source: '/stylus-by-example/hello_world',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/hello_world',
    permanent: false,
  },
  {
    source: '/stylus-by-example/inheritance',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/applications',
    permanent: false,
  },
  {
    source: '/stylus-by-example/primitive_data_types',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/primitive_data_types',
    permanent: false,
  },
  {
    source: '/stylus-by-example/sending_ether',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/sending_ether',
    permanent: false,
  },
  {
    source: '/stylus-by-example/variables',
    destination:
      'https://github.com/OffchainLabs/stylus-by-example/tree/master/example_code/basic_examples/variables',
    permanent: false,
  },
  {
    source: '/stylus/concepts/public-preview-expectations',
    destination: '/stylus/gentle-introduction',
    permanent: false,
  },
  {
    source: '/stylus/concepts/stylus-cache-manager',
    destination: '/stylus/how-tos/caching-contracts',
    permanent: false,
  },
  {
    source: '/stylus/concepts/stylus-gas',
    destination: '/stylus/concepts/gas-metering',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/adding-support-for-new-languages',
    destination: '/stylus/how-tos/deploying-non-rust-wasm-contracts',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/cache-contracts',
    destination: '/stylus/how-tos/caching-contracts',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/debug-stylus-transactions',
    destination: '/stylus/cli-tools/debugging-tx',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/debugging-stylus-tx',
    destination: '/stylus/cli-tools/debugging-tx',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/local-stylus-dev-node',
    destination: '/run-a-node/run-nitro-dev-node',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/testing-contracts',
    destination: '/stylus/fundamentals/testing-contracts',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/using-stylus-cli',
    destination: '/stylus/cli-tools/overview',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/verify-contracts',
    destination: '/stylus/cli-tools/verify-contracts',
    permanent: false,
  },
  {
    source: '/stylus/how-tos/verifying-contracts',
    destination: '/stylus/cli-tools/verify-contracts',
    permanent: false,
  },
  {
    source: '/stylus/reference/cargo-stylus',
    destination: '/stylus/gentle-introduction',
    permanent: false,
  },
  {
    source: '/stylus/reference/project-structure',
    destination: '/stylus/fundamentals/project-structure',
    permanent: false,
  },
  {
    source: '/stylus/reference/testnet-information',
    destination: '/stylus',
    permanent: false,
  },
  {
    source: '/stylus/rust-sdk-guide',
    destination: '/stylus/reference/rust-sdk-guide',
    permanent: false,
  },
  {
    source: '/stylus/stylus-gentle-introduction',
    destination: '/stylus/gentle-introduction',
    permanent: false,
  },
  {
    source: '/stylus/stylus-overview',
    destination: '/stylus',
    permanent: false,
  },
  {
    source: '/stylus/stylus-quickstart',
    destination: '/stylus/quickstart',
    permanent: false,
  },
  {
    source: '/stylus/tools/stylus-cli',
    destination: '/stylus/cli-tools/overview',
    permanent: false,
  },
  {
    source: '/stylus/tools/using-stylus-cli',
    destination: '/stylus/cli-tools/overview',
    permanent: false,
  },
  {
    source: '/stylus/using-cli',
    destination: '/stylus/cli-tools/overview',
    permanent: false,
  },
  {
    source: '/time',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/block-numbers-and-time',
    permanent: false,
  },
  {
    source: '/time_in_arbitrum',
    destination: '/arbitrum-essentials/arbitrum-vs-ethereum/block-numbers-and-time',
    permanent: false,
  },
  {
    source: '/tutorials',
    destination: '/build-decentralized-apps/quickstart-solidity-remix',
    permanent: false,
  },
  {
    source: '/tx_lifecycle',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/tx-lifecycle',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/txlifecycle',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
  {
    source: '/useful_addresses',
    destination: '/arbitrum-essentials/reference/contract-addresses',
    permanent: false,
  },
  {
    source: '/useful-addresses',
    destination: '/arbitrum-essentials/reference/contract-addresses',
    permanent: false,
  },
  {
    source: '/welcome',
    destination: '/get-started',
    permanent: false,
  },
  {
    source: '/welcome/arbitrum-gentle-introduction',
    destination: '/get-started/arbitrum-introduction',
    permanent: false,
  },
  {
    source: '/welcome/get-started',
    destination: '/get-started',
    permanent: true,
  },
  {
    source: '/why-nitro',
    destination: '/how-arbitrum-works/inside-arbitrum-nitro',
    permanent: false,
  },
  {
    source: '/withdrawals',
    destination: '/how-arbitrum-works/deep-dives/transaction-lifecycle',
    permanent: false,
  },
];
