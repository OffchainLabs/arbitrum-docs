/**
 * Tests for the contract-address snapshot: reading the Chain SDK source text, validating a
 * snapshot, and turning one into the rows the renderer takes. Fixture text stands in for GitHub
 * and fixture addresses for the chains, so nothing here touches a network.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  type ContractAddressSnapshot,
  type FactoryNetwork,
  parseAddressMap,
  parseLatestVersion,
  snapshotRows,
  validateSnapshot,
} from './contract-addresses-snapshot.ts';
import type { Chain } from './contract-addresses.ts';

const CHAINS: Chain[] = [{ key: 'demo', label: 'Demo Chain', childId: 42161, parentId: 1 }];

const FACTORY_NETWORKS: FactoryNetwork[] = [
  { label: 'Ethereum', chainId: 1 },
  { label: 'Demo Chain', chainId: 42161 },
];

const VERSION_SOURCE = `export const rollupCreatorABI = [
  { name: 'initialOwner', internalType: 'address', type: 'address' },
] as const;

/**
 * - [__View Contract on Arbitrum One Arbiscan__](https://arbiscan.io/address/0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B)
 */
export const rollupCreatorAddress = {
  1: '0xe06Bc77336E201c4C08751918A4bB99ddf0e1Bf7',
  42161: '0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B',
} as const;

export const rollupCreatorConfig = {
  address: rollupCreatorAddress,
  abi: rollupCreatorABI,
} as const;
`;

function validSnapshot(): ContractAddressSnapshot {
  return {
    chains: {
      demo: {
        rollup: '0x4DCeB440657f21083db8aDd07665f8ddBe1DCfc0',
        coreProxyAdmin: '0x554723262467F125Ac9e1cDFa9Ce15cc53822dbD',
        fraudProof: {
          ChallengeManager: '0xA5565d266c3c3Ee90B16Be8A5b13d587ef559fB0',
          OneStepProver0: '0x35FBC5F03d86E88973B06Fb9C5a913D54AbdF731',
          OneStepProverMemory: '0xe0ba77e0E24de5369e3B268Ea79fDe716e2EC48b',
          OneStepProverMath: '0xaB9596a0aaF28bc798c453434EC2DC0F8F0bF921',
          OneStepProverHostIo: '0xa07cD154340CC74EcF156FFB9fb378Ee29Ca71Cf',
          OneStepProofEntry: '0x4397fE1E959Ba81B9D5f1A9679Ddd891955A42d6',
        },
      },
    },
    factories: {
      RollupCreator: {
        version: '3.2',
        addresses: {
          '1': '0xe06Bc77336E201c4C08751918A4bB99ddf0e1Bf7',
          '42161': '0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B',
        },
      },
      TokenBridgeCreator: {
        version: '1.2',
        addresses: {
          '1': '0x60D9A46F24D5a35b95A78Dd3E793e55D94EE0660',
          '42161': '0x2f5624dc8800dfA0A82AC03509Ef8bb8E7Ac000e',
        },
      },
    },
  };
}

/** A fresh snapshot the test can break without touching the next test's input. */
function broken(edit: (snapshot: ContractAddressSnapshot) => void): ContractAddressSnapshot {
  const snapshot = validSnapshot();
  edit(snapshot);
  return snapshot;
}

describe('parseLatestVersion', () => {
  it('reads the version the index re-exports', () => {
    const index = "// export the latest version\nexport * from './v3.2';\n";
    assert.equal(parseLatestVersion(index), '3.2');
  });

  it('throws when the index re-exports no version file', () => {
    assert.throws(() => parseLatestVersion("export * from './latest';\n"), /re-export/);
  });

  it('throws when the index re-exports two version files', () => {
    assert.throws(
      () => parseLatestVersion("export * from './v3.1';\nexport * from './v3.2';\n"),
      /re-export/,
    );
  });
});

describe('parseAddressMap', () => {
  it('reads every chain id of the named export', () => {
    assert.deepEqual(parseAddressMap(VERSION_SOURCE, 'rollupCreatorAddress'), {
      '1': '0xe06Bc77336E201c4C08751918A4bB99ddf0e1Bf7',
      '42161': '0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B',
    });
  });

  it('throws when the export is absent', () => {
    assert.throws(
      () => parseAddressMap(VERSION_SOURCE, 'tokenBridgeCreatorAddress'),
      /tokenBridgeCreatorAddress/,
    );
  });

  it('throws on an entry it cannot read, so a format change never drops a chain', () => {
    const source = VERSION_SOURCE.replace(
      "42161: '0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B',",
      '[arbitrumOne.id]: FACTORY,',
    );
    assert.throws(() => parseAddressMap(source, 'rollupCreatorAddress'), /arbitrumOne/);
  });

  it('throws on an empty map', () => {
    const source = 'export const rollupCreatorAddress = {\n} as const;\n';
    assert.throws(() => parseAddressMap(source, 'rollupCreatorAddress'), /no address/);
  });
});

describe('validateSnapshot', () => {
  it('returns a valid snapshot unchanged', () => {
    assert.deepEqual(validateSnapshot(validSnapshot(), CHAINS, FACTORY_NETWORKS), validSnapshot());
  });

  it('normalises a lowercase address to its EIP-55 checksum', () => {
    const snapshot = broken((s) => {
      s.chains.demo.rollup = '0x4dceb440657f21083db8add07665f8ddbe1dcfc0';
    });
    assert.equal(
      validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS).chains.demo.rollup,
      '0x4DCeB440657f21083db8aDd07665f8ddBe1DCfc0',
    );
  });

  it('rejects a missing chain', () => {
    const snapshot = broken((s) => {
      delete (s.chains as Record<string, unknown>).demo;
    });
    assert.throws(() => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS), /demo: missing/);
  });

  it('rejects a missing fraud-proof contract', () => {
    const snapshot = broken((s) => {
      delete (s.chains.demo.fraudProof as Record<string, string>).OneStepProverMath;
    });
    assert.throws(
      () => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS),
      /demo: fraudProof\.OneStepProverMath/,
    );
  });

  it('rejects a factory with no address for a listed network', () => {
    const snapshot = broken((s) => {
      delete s.factories.RollupCreator.addresses['42161'];
    });
    assert.throws(
      () => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS),
      /RollupCreator: no address for Demo Chain \(42161\)/,
    );
  });

  it('rejects an address with a wrong checksum', () => {
    const snapshot = broken((s) => {
      s.chains.demo.coreProxyAdmin = '0x554723262467F125Ac9e1cDFa9Ce15cc53822dbd';
    });
    assert.throws(
      () => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS),
      /demo: coreProxyAdmin/,
    );
  });

  it('rejects the zero address, which an unset slot or getter returns', () => {
    const snapshot = broken((s) => {
      s.chains.demo.fraudProof.ChallengeManager = '0x0000000000000000000000000000000000000000';
    });
    assert.throws(
      () => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS),
      /demo: fraudProof\.ChallengeManager: zero address/,
    );
  });

  it('rejects a factory without a version', () => {
    const snapshot = broken((s) => {
      s.factories.TokenBridgeCreator.version = '';
    });
    assert.throws(
      () => validateSnapshot(snapshot, CHAINS, FACTORY_NETWORKS),
      /TokenBridgeCreator: version/,
    );
  });
});

describe('snapshotRows', () => {
  const rows = snapshotRows(validSnapshot(), CHAINS);

  it('keys every row by chain key', () => {
    assert.deepEqual(rows.rollup, { demo: '0x4DCeB440657f21083db8aDd07665f8ddBe1DCfc0' });
    assert.deepEqual(rows.coreProxyAdmin, { demo: '0x554723262467F125Ac9e1cDFa9Ce15cc53822dbD' });
  });

  it('keeps the fraud-proof rows in rendering order', () => {
    assert.deepEqual(Object.keys(rows.fraudProof), [
      'ChallengeManager',
      'OneStepProver0',
      'OneStepProverMemory',
      'OneStepProverMath',
      'OneStepProverHostIo',
      'OneStepProofEntry',
    ]);
  });

  it('picks each factory address by the child chain id', () => {
    assert.deepEqual(rows.factories, {
      RollupCreator: { demo: '0xF5962AD061A1aD6F38F340F5b267b3593cC1Cd7B' },
      TokenBridgeCreator: { demo: '0x2f5624dc8800dfA0A82AC03509Ef8bb8E7Ac000e' },
    });
  });
});
