---
title: 'Arbitrum moving parts'
widget: transaction-submission-flow
# Sub-lines say what each node does here. The overrides keep the shared parts unchanged for the
# Nitro flow and the static SVG.
parts:
  - you-child
  - rpc
  - seq: { tech: 'Orders transactions' }
  - relay: { tech: 'Fans out the feed' }
  - fullnodes
  - retryable
  - poster: { tech: 'Compresses and posts' }
  - validators
  - you-parent
  - inbox
  - seqinbox
  - rollup
  - bridge
  - outbox
  - challenge
# Each label names what travels along the edge, read without the caption.
edges:
  send: 'you-child -> rpc "Signed transaction"'
  forward: 'rpc -> seq "Forwards"'
  feed: 'seq -> fullnodes "Sequencer feed: each block"'
  relay-in: 'seq -> relay "Feed" dashed'
  relay-out: 'relay -> fullnodes "Forwards" dashed'
  share: 'seq -> poster "Sequenced messages"'
  ticket: 'seq -> retryable "ArbOS creates ticket"'
  post: 'poster -> seqinbox "Compressed batch"'
  append: 'seqinbox -> bridge "Accumulator entry"'
  read: 'seqinbox -> fullnodes "Nodes read batches"'
  same-state: 'fullnodes -> validators "Same state"'
  assert: 'validators <-> rollup "Assertion and bond" "Reads parent assertion"'
  dispute: 'rollup -> challenge "Disputes"'
  confirm: 'rollup -> outbox "Confirmed send root"'
  release: 'outbox -> bridge "Releases ETH"'
  create: 'you-parent -> inbox "Sends a message"'
  enqueue: 'inbox -> bridge "Message and ETH"'
  delayed: 'inbox -> seq "Delayed messages"'
  force: 'inbox -> seqinbox "forceInclusion"'
  execute: 'you-parent -> outbox "executeTransaction with a Merkle proof"'
paths:
  - id: direct
    label: 'Send a transaction'
    steps: [submit, execute, fast-feed, feed, batch, finalize, assert, settle]
  - id: deposit-eth
    label: 'Deposit ETH'
    steps: [deposit-eth, wait-parent, sequence-delayed, deposit-arrives, batch, finalize]
  - id: retryable
    label: 'Deposit with a retryable ticket'
    steps: [create-ticket, wait-parent, sequence-delayed, ticket-created, auto-redeem, feed, batch, finalize, assert, settle]
  - id: withdraw
    label: 'Withdraw to the parent chain'
    steps: [withdraw-call, send-root, batch, assert, settle, execute-withdrawal]
  - id: force
    label: 'Force a transaction in'
    steps: [sequencer-ignores, force-send, force-wait, force-include, force-read]
  - id: dispute
    label: 'Dispute a wrong assertion'
    steps: [wrong-assertion, detect, counter-assertion, bisect, one-step-proof]
card:
  overviewTab: 'What happens'
  failureTab: 'If it fails'
  symptoms: 'What you see'
  impact: 'Impact on the transaction'
  recovery: 'What to do'
  showFlag: false
# Map units. Parts are box centers. Every route, label and badge is checked for overlaps by
# `pnpm diagrams:generate`.
map:
  size: [1160, 712]
  bands:
    child: [6, 24, 1148, 304]
    parent: [6, 384, 1148, 320]
  parts:
    you-child: [100, 110]
    rpc: [320, 110]
    seq: [540, 110]
    relay: [760, 110]
    fullnodes: [980, 110]
    poster: [540, 250]
    retryable: [760, 250]
    validators: [980, 250]
    you-parent: [100, 470]
    inbox: [320, 470]
    seqinbox: [540, 470]
    rollup: [980, 470]
    bridge: [320, 610]
    outbox: [760, 610]
    challenge: [980, 610]
  edges:
    send: { label: [210, 72] }
    forward: { label: [430, 72] }
    relay-in: { label: [650, 132] }
    relay-out: { label: [870, 72] }
    feed: { points: [[580, 82], [580, 52], [940, 52], [940, 82]] }
    share: { label: [548, 204], anchor: start }
    ticket: { from: [s, 60], to: n }
    post: { label: [548, 404], anchor: start }
    append:
      points: [[510, 498], [510, 596], [405, 596]]
      label: [502, 548]
      anchor: end
    read:
      points: [[625, 462], [870, 462], [870, 128], [895, 128]]
      label: [862, 300]
      anchor: end
    same-state: {}
    assert: { label: [988, 320], anchor: start, back: [988, 410], backAnchor: start }
    dispute: { label: [994, 544], anchor: start }
    confirm: { from: [w, 20], to: n, label: [752, 540], anchor: end }
    release: { from: [w, 14], to: [e, 14], label: [600, 648] }
    create: { label: [210, 432] }
    enqueue: { label: [290, 544], anchor: end }
    delayed: { points: [[360, 442], [360, 180], [500, 180], [500, 138]] }
    force: { label: [430, 426] }
    execute:
      points: [[100, 498], [100, 662], [760, 662], [760, 638]]
      label: [430, 680]
      mark: [180, 662]
  groups:
    - { group: offchain, parts: [seq, poster], at: [560, 300] }
    - { group: offchain, parts: [validators], label: 'incl.', at: [990, 300] }
---

## Submit {#submit}

parts: you-child, rpc, seq
edges: send, forward
code: nitro/execution/gethexec/sequencer.go
cites: sequencer.go:678, 681, 708, nitro/execution/gethexec/tx_pre_checker.go:141, 185, 246
lane: child
docs: [How transactions reach the Sequencer](/how-arbitrum-works/deep-dives/sequencer-transaction-flow#how-transactions-reach-the-sequencer)
summary: Your wallet sends the signed transaction to an RPC node, which forwards it.

Your wallet sends the signed transaction to an RPC node with `eth_sendRawTransaction` or `eth_sendRawTransactionSync`. The RPC node forwards it to the Sequencer. Before the Sequencer admits the transaction to its queue, it runs pre-checks. A used nonce, too little balance or a fee cap below the base fee returns an error at once. Otherwise, `eth_sendRawTransaction` returns the transaction hash when the transaction enters the queue.

### Failure

**Symptoms.** `eth_sendRawTransaction` returned the transaction hash, but no receipt appears.

**Impact.** A transaction that passes the pre-checks can still be dropped before it reaches a block, for example because of a nonce gap, a fee cap below the base fee, or a queue timeout. `eth_sendRawTransaction` does not return these errors, and a dropped transaction has no receipt.

**Recovery.** If you need these errors, send the transaction with `eth_sendRawTransactionSync`. It returns inclusion errors as well as pre-check errors.

## Wait for a round, then execute {#execute}

parts: seq
code: nitro/execution/gethexec/pga_tx_orderer.go
cites: nitro/execution/gethexec/sequencer.go:1221, pga_tx_orderer.go:84, 90, nitro/execution/gethexec/sequencer.go:125, 131, 1280, pga_tx_orderer.go:92, 104, nitro/execution/gethexec/full_sequencing_hooks.go:163, 168
lane: child
docs: [Priority Gas Auction](/how-arbitrum-works/priority-gas-auction/pga)
detail: seq -> pga-round -> fast-feed
summary: The Sequencer orders it in a Priority Gas Auction round and executes it.
time: {var:arbOnePgaRoundMs} ms rounds

The transaction waits in the Sequencer's waiting list until the next Priority Gas Auction (PGA) round. On Arbitrum One, each block has {var:arbOnePgaRoundsPerBlock} rounds of {var:arbOnePgaRoundMs} ms. When the round's execute phase starts, the Sequencer takes transactions from the priority queue, highest priority first, and ArbOS executes each one into the block the Sequencer is building.

If you sent the transaction with `eth_sendRawTransactionSync`, the call returns here with a partial receipt. Its `blockHash` is `0x000…000`, because the block is not sealed yet. If the block then fails, for example after a disk write error or a Sequencer crash, that receipt is retracted. To get the canonical receipt with its `blockHash`, poll `eth_getTransactionReceipt`.

## Publish on the Fast Feed {#fast-feed}

parts: seq
code: nitro/transactionfeed/message.go
cites: nitro/arbos/block_processor.go:421, nitro/execution/gethexec/full_sequencing_hooks.go:143, 150, 158, message.go:30, 35, 42
lane: child
docs: [Fast Feed](/how-arbitrum-works/priority-gas-auction/fast-feed)
summary: Paid subscribers see each transaction as soon as it executes.

As soon as the Sequencer executes the transaction, it publishes it on the Fast Feed, inside the PGA round and before the block closes. Each message carries the PGA round, a tentative block number and a partial receipt with no block hash. The Fast Feed is a paid, authenticated stream. It is an early signal, not a confirmation level.

## Publish the block {#feed}

parts: seq, fullnodes
edges: feed
code: nitro/broadcaster/broadcaster.go
cites: nitro/arbnode/transaction_streamer.go:1252, 1258, broadcaster.go:77
finality: soft-confirmation
lane: child
docs: [Finality and reorgs](/how-arbitrum-works/reference/finality-and-reorgs)
summary: The block closes and goes out on the Sequencer feed: a soft confirmation.
time: Under 1 second

The block closes. The Sequencer stores it, then broadcasts it on the Sequencer feed. Full nodes execute it and serve it under the `latest` block tag. This is a soft confirmation. It is a promise from the Sequencer that the parent chain does not back yet.

## Batch and post {#batch}

parts: seq, poster, seqinbox, bridge
edges: share, post, append
code: nitro/arbnode/batch_poster.go
cites: batch_poster.go:1621, 1212, 88, 89, nitro-contracts/src/bridge/SequencerInbox.sol:343, 733
lane: parent
docs: [Batch poster](/how-arbitrum-works/deep-dives/batchposter)
summary: The batch poster compresses new blocks into a batch and posts it.

The batch poster reads new messages from the Sequencer and compresses them with Brotli into a batch. It posts the batch to SequencerInbox on the parent chain, as calldata or in EIP-4844 blobs. SequencerInbox appends the batch to the Bridge's accumulator.

## Finalize on the parent chain {#finalize}

parts: seqinbox, fullnodes
edges: read
code: nitro/arbnode/inbox_reader.go
cites: inbox_reader.go:213, 230, 236, 244, consensus_execution_syncer.go:126, 155
finality: hard
lane: parent
docs: [Finality and reorgs](/how-arbitrum-works/reference/finality-and-reorgs)
summary: The parent chain finalizes the batch. The order of your transaction is fixed.
time: About 12 to 15 minutes

Full nodes read the batch from SequencerInbox. The parent chain block that holds it becomes safe, then finalized. Nodes then serve the child chain block under the `safe` and `finalized` block tags. This is hard finality. Only a deep parent chain reorg can revert a safe block. A finalized block reverts only if the parent chain reverts a finalized block.

## Assert {#assert}

parts: fullnodes, validators, rollup
edges: same-state, assert
code: nitro/bold/assertions/poster.go
cites: poster.go:211, 228, 261, nitro-contracts/src/rollup/RollupUserLogic.sol:164, nitro-contracts/src/rollup/RollupCore.sol:412, 475, 487, 515
lane: parent
docs: [Assertions](/how-arbitrum-works/deep-dives/assertions)
summary: A proposer posts the resulting state to the Rollup contract, with a bond.
time: About every hour

A proposer runs the same state transition function as every node. It posts the state after the posted batches as an assertion to the Rollup contract on the parent chain, backed by a bond. On Arbitrum One, assertions come about an hour apart.

An assertion doesn't wait for your batch. When the Rollup contract creates an assertion, it records how many batches SequencerInbox holds at that moment, and the next assertion must end exactly there. So a new batch is covered by the assertion after next.

## Settle {#settle}

parts: rollup, outbox
edges: confirm
code: nitro-contracts/src/rollup/RollupUserLogic.sol
cites: RollupUserLogic.sol:75, 82, 104, 111, RollupCore.sol:297, 300
finality: settled
lane: parent
docs: [Child to parent chain messaging](/how-arbitrum-works/deep-dives/l2-to-l1-messaging)
summary: After the challenge period, the assertion is confirmed and its send root reaches the Outbox.
time: {var:arbOneDisputeWindowDays} days

On Arbitrum One, the challenge period is {var:arbOneDisputeWindowDays} days. After it ends, a validator confirms the assertion on the Rollup contract. If another assertion competes with it, only the winner of the challenge can be confirmed. Confirmation sends the assertion's send root to the Outbox. A withdrawal from the blocks it covers can then run, but someone must still call `Outbox.executeTransaction` for it. An assertion never reorgs the child chain. A rejected assertion only keeps an invalid state from being confirmed.

## Deposit ETH {#deposit-eth}

parts: you-parent, inbox, bridge
edges: create, enqueue
code: nitro-contracts/src/bridge/Inbox.sol
cites: Inbox.sol:202, 206, 208, 212, AbsInbox.sol:322, 336, AbsBridge.sol:187
lane: parent
docs: [Depositing native tokens](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#depositing-native-tokens)
summary: You call depositEth on the Inbox on the parent chain, with the ETH as the value.

You call `depositEth` on the Inbox contract on the parent chain and send the ETH with the call. There are no gas parameters, because a deposit runs no code on the child chain. Inbox passes the message to the Bridge, which holds the ETH and adds the message to the delayed inbox. If a contract calls `depositEth`, or an account with EIP-7702 code does, the ETH goes to the caller's alias on the child chain, not to its own address.

## Your ETH arrives {#deposit-arrives}

parts: seq, fullnodes
edges: feed
code: nitro/arbos/tx_processor.go
cites: nitro/arbos/parse_l2.go:67, 277, 289, tx_processor.go:237, 260, 267
finality: soft-confirmation
lane: child
docs: [Depositing native tokens](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#depositing-native-tokens)
summary: ArbOS mints the ETH to your address, and the block goes out on the Sequencer feed.
time: Under 1 second

ArbOS turns the message into a deposit transaction. It mints the ETH on the child chain and transfers it to the destination address. No EVM code runs, so the deposit uses no child chain gas, and a contract at the destination does not run its `receive` function. The Sequencer broadcasts the block on the Sequencer feed, and your ETH appears on Arbitrum One.

## Create the ticket {#create-ticket}

parts: you-parent, inbox, bridge
edges: create, enqueue
code: nitro-contracts/src/bridge/Inbox.sol
cites: Inbox.sol:261, AbsInbox.sol:234, 298, 331, Inbox.sol:323, AbsBridge.sol:187
lane: parent
docs: [Retryable tickets](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#retryable-tickets)
summary: Your app calls createRetryableTicket on the Delayed Inbox, with ETH.

Your app calls `createRetryableTicket` on the Inbox contract on the parent chain. The ETH you send must cover `maxSubmissionCost + l2CallValue + gasLimit × maxFeePerGas`, or the call reverts. `maxSubmissionCost` must also cover the submission fee for your calldata. Inbox passes the message to the Bridge, which holds the ETH and adds the message to the delayed inbox.

## Wait for the parent chain {#wait-parent}

parts: inbox
code: nitro/arbnode/delayed_sequencer.go
cites: delayed_sequencer.go:120, 124, 126, 69, 70, 164, nitro-contracts/src/bridge/SequencerInbox.sol:273, 300
lane: parent
docs: [Forced transactions](/how-arbitrum-works/deep-dives/forced-transactions)
summary: The Sequencer waits until the parent chain block with the message is safe.

The Sequencer does not read the message at once. By default, it waits until the parent chain block that holds the message is safe. An operator can make it wait for finalized instead. If the Sequencer does not include the message, anyone can force-include it once the force-inclusion window ends, at most {var:arbOneForceIncludePeriodHours} hours on Arbitrum One. The window is the smaller of that and the delay buffer.

## Sequence the message {#sequence-delayed}

parts: inbox, seq
edges: delayed
code: nitro/execution/gethexec/executionengine.go
cites: nitro/arbnode/delayed_sequencer.go:183, nitro/execution/gethexec/sequencer.go:1871, executionengine.go:937, 1075, 1085
lane: child
docs: [Transacting through the Delayed Inbox](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#transacting-via-the-delayed-inbox)
summary: The Sequencer reads the message from the Delayed Inbox and builds a block from it.

The Sequencer reads the message from the delayed inbox and builds a child chain block from it. It takes delayed messages in the order the Bridge recorded them. The message does not go through the PGA rounds.

## Ticket created {#ticket-created}

parts: seq, retryable
edges: ticket
code: nitro/arbos/tx_processor.go
cites: tx_processor.go:276, 404, 407, 427, nitro/arbos/retryables/retryable.go:24, nitro-contracts/src/bridge/Inbox.sol:324, nitro/arbnode/delayed.go:232, parse_l2.go:364, nitro-contracts/src/bridge/AbsInbox.sol:243, 246
lane: child
docs: [Retryable tickets](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#retryable-tickets)
summary: ArbOS creates the ticket, which lives for one week.

ArbOS creates the ticket with a lifetime of one week. The ArbRetryableTx precompile emits `TicketCreated` with the ticket ID. The ticket's sender on the child chain is an alias, the parent chain address plus `0x1111000000000000000000000000000000001111`. If a contract sent the message, call `AddressAliasHelper.undoL1ToL2Alias` to get the contract's address back. Inbox also aliases a refund address that is a contract.

## Auto-redeem {#auto-redeem}

parts: retryable
code: nitro/precompiles/ArbRetryableTx.go
cites: nitro/arbos/tx_processor.go:322, 439, 484, 514, nitro/arbos/block_processor.go:434, 719, ArbRetryableTx.go:50, 184, nitro/arbos/retryables/retryable.go:269, 173, nitro/arbos/parse_l2.go:371
lane: child
docs: [Retryable tickets](/how-arbitrum-works/deep-dives/l1-to-l2-messaging#retryable-tickets)
summary: If the gas you paid covers it, ArbOS runs the ticket's call in the same block.

ArbOS checks the sender's child chain balance, which includes the ETH you deposited. If it covers `gasLimit × maxFeePerGas`, `maxFeePerGas` is at least the base fee, and `gasLimit` is at least 21,000, ArbOS schedules a redeem. The redeem runs in the same block, right after the ticket. ArbOS refunds the unused fees to `excessFeeRefundAddress`.

### Failure

**Symptoms.** `TicketCreated` appears, but no successful redeem of the ticket follows.

**Impact.** The ticket's call has not run. The ticket waits in the retryable buffer and expires one week after it was created, unless someone keeps it alive.

**Recovery.** Anyone can call `ArbRetryableTx.redeem` with the ticket ID to try again with more gas. `ArbRetryableTx.keepalive` adds one more week to the lifetime. If the ticket expires, ArbOS sends the call value to `callValueRefundAddress`.

## Request the withdrawal {#withdraw-call}

parts: you-child, rpc, seq
edges: send, forward
code: nitro/precompiles/ArbSys.go
cites: ArbSys.go:239, 240, 113, nitro/execution/gethexec/sequencer.go:678
lane: child
docs: [Withdrawing ETH](/arbitrum-essentials/bridging/withdraw/eth-and-messages#withdrawing-eth)
summary: You call ArbSys.withdrawEth, or sendTxToL1 for any message, on the child chain.

To withdraw ETH, your wallet calls `withdrawEth` on the ArbSys precompile. The ETH to withdraw is the call value, and the argument is your address on the parent chain. To send any other message, call `sendTxToL1` with the calldata for the parent chain contract. `withdrawEth` is `sendTxToL1` with empty calldata.

The transaction takes the usual path: your wallet sends it to an RPC node, and the RPC node forwards it to the Sequencer.

## Add the message to the send root {#send-root}

parts: seq, fullnodes
edges: feed
code: nitro/precompiles/ArbSys.go
cites: ArbSys.go:177, 153, 166, 202, nitro/arbos/block_processor.go:844, 849, nitro/arbnode/transaction_streamer.go:1258
finality: soft-confirmation
lane: child
docs: [Child to parent chain messaging](/how-arbitrum-works/deep-dives/l2-to-l1-messaging#protocol-flow)
summary: The transaction runs and adds your message to the send root, a Merkle root.

The Sequencer executes the transaction. ArbSys burns the ETH you sent, hashes the message and appends the hash to a Merkle tree of outgoing messages in ArbOS state. The `L2ToL1Tx` event records the message and its position in that tree.

Each block header stores the root of this tree, called the send root. The Sequencer sends the block to full nodes on the Sequencer feed, so the withdrawal is soft-confirmed. Your ETH is now off the child chain, but it stays in the Bridge on the parent chain until you execute the withdrawal.

## Execute the withdrawal {#execute-withdrawal}

parts: you-parent, outbox, bridge
edges: execute, release
code: nitro-contracts/src/bridge/AbsOutbox.sol
cites: nitro/execution/nodeinterface/node_interface.go:175, nitro-contracts/src/bridge/AbsOutbox.sol:158, 253, 257, 262, AbsBridge.sol:200, Bridge.sol:50
lane: parent
docs: [Executing the message on the parent chain](/arbitrum-essentials/bridging/withdraw/eth-and-messages#executing-the-message-on-the-parent-chain)
summary: You call Outbox.executeTransaction with a Merkle proof, and the Bridge releases the ETH.

Once the assertion is confirmed, get a Merkle proof for your message from `NodeInterface.constructOutboxProof` on the child chain. Then call `executeTransaction` on the Outbox on the parent chain, with the proof and the message fields. The Outbox checks the proof against the send roots of confirmed assertions and marks the message as spent. It then calls the Bridge, which sends the ETH and any calldata to the destination.

Nothing runs this step automatically. You, or anyone with the proof, must send the transaction. The ETH always goes to the destination in the message.

### Failure

**Symptoms.** `executeTransaction` reverts with `UnknownRoot`, `AlreadySpent` or an error from the destination contract.

**Impact.** `UnknownRoot` means the proof leads to a root the Outbox does not hold. The Outbox learns a send root only when the Rollup contract confirms the assertion, so every proof fails this way before confirmation. `AlreadySpent` means the message was already executed. If the call to the destination fails, the whole transaction reverts and the message stays unspent.

**Recovery.** Wait until the assertion is confirmed, then build the proof again and retry. Before you retry, call `Outbox.isSpent` with the message's index to check whether someone already executed it.

## The Sequencer ignores you {#sequencer-ignores}

parts: seq
code: nitro-contracts/src/bridge/SequencerInbox.sol
cites: SequencerInbox.sol:352, 368
lane: child
docs: [Why forced transactions matter](/how-arbitrum-works/deep-dives/forced-transactions#why-forced-transactions-matter)
summary: The Sequencer ignores your transactions, or is offline.

Your transactions do not reach a block. The Sequencer is offline, or it leaves them out. The Sequencer decides what goes into child chain blocks, and only its batch poster can post batches to the Sequencer Inbox.

The Sequencer can delay your transaction, but it cannot block it for good. You can still reach the chain through the parent chain.

## Send to the Delayed Inbox {#force-send}

parts: you-parent, inbox
edges: create
code: nitro-contracts/src/bridge/AbsInbox.sol
cites: AbsInbox.sol:151, 155, 331, Inbox.sol:323, AbsBridge.sol:160, 187
lane: parent
docs: [What you can force-include](/how-arbitrum-works/deep-dives/forced-transactions#what-you-can-force-include)
summary: You send the signed transaction to the Delayed Inbox on the parent chain instead.

Sign the child chain transaction as usual. Instead of sending it to an RPC node, call `sendL2Message` on the Inbox contract on the parent chain, with the signed transaction as the message. The Inbox passes the message to the Bridge, which adds it to the delayed inbox with the number of the parent chain block that holds it.

The same path works for ETH deposits, retryable tickets and unsigned messages. Each has its own Inbox function.

## Wait out the window {#force-wait}

parts: inbox
code: nitro-contracts/src/bridge/SequencerInbox.sol
cites: SequencerInbox.sol:292, 297, 770, 300, 755
lane: parent
docs: [How the Censorship Timeout shortens the window](/how-arbitrum-works/deep-dives/forced-transactions#how-the-censorship-timeout-shortens-the-window)
summary: The message waits out the force-inclusion window.
time: up to {var:arbOneForceIncludePeriodHours} hours

The message waits in the delayed inbox until the force-inclusion window ends. The window is the smaller of `delayBlocks` and the delay buffer. On Arbitrum One, `delayBlocks` is {var:arbOneForceIncludePeriodBlocks} parent chain blocks, about {var:arbOneForceIncludePeriodHours} hours. The window counts from the parent chain block that holds your message.

To get the deadline, call `forceInclusionDeadline` on the Sequencer Inbox with that block number. If the Sequencer comes back during the wait, it adds the message in order, and you need no further step.

## Force-include the message {#force-include}

parts: inbox, seqinbox
edges: force
code: nitro-contracts/src/bridge/SequencerInbox.sol
cites: SequencerInbox.sol:273, 300, 307, 312, 318, AbsBridge.sol:188
lane: parent
docs: [After the window ends](/how-arbitrum-works/deep-dives/forced-transactions#after-the-window-ends)
summary: Anyone calls forceInclusion, which moves the message into the Sequencer Inbox.

Once the window has passed, anyone can call `forceInclusion` on the Sequencer Inbox. The caller passes the message details that the Bridge emitted in its `MessageDelivered` event. The Sequencer Inbox checks them against the delayed inbox. It then adds an empty batch that marks your message, and every earlier waiting message, as read.

### Failure

**Symptoms.** `forceInclusion` reverts with `ForceIncludeBlockTooSoon`, `DelayedBackwards` or `IncorrectMessagePreimage`.

**Impact.** `ForceIncludeBlockTooSoon` means the window has not ended, and the message keeps waiting. `DelayedBackwards` means the message is already included, by the Sequencer or by another force inclusion. `IncorrectMessagePreimage` means the message details do not match the delayed inbox.

**Recovery.** Call `forceInclusionDeadline` again right before you call `forceInclusion`, and call it from the block after the deadline. If you get `DelayedBackwards`, look for your transaction on the child chain. If you get `IncorrectMessagePreimage`, copy the details again from the `MessageDelivered` event for your message.

## Execute at that position {#force-read}

parts: seqinbox, fullnodes
edges: read
code: nitro/arbstate/inbox.go
cites: nitro/arbnode/inbox_reader.go:495, 664, inbox.go:383, 433, nitro-contracts/src/bridge/SequencerInbox.sol:728
lane: child
docs: [How a forced transaction works](/how-arbitrum-works/deep-dives/forced-transactions#how-a-forced-transaction-works)
summary: Every node executes the message at that position. The Sequencer cannot leave it out.

Full nodes read the new batch from the Sequencer Inbox. The batch carries no transactions of its own. Each node takes the waiting messages from the delayed inbox and executes them at that position in the chain. Every later batch must start after these messages, so the Sequencer cannot leave your transaction out.

If the Sequencer soft-confirmed blocks that it never posted, nodes that follow the Sequencer feed drop those blocks in a reorg when they read the forced batch.

## Wrong assertion posted {#wrong-assertion}

parts: validators, rollup
edges: assert
code: nitro-contracts/src/rollup/RollupUserLogic.sol
cites: RollupUserLogic.sol:375, 383, 384, 24, 104, 111
lane: parent
docs: [Staking and validator incentives](/how-arbitrum-works/deep-dives/assertions#staking-and-validator-incentives)
summary: A proposer posts an assertion with a wrong state, and bonds on it.

A proposer posts an assertion that claims a wrong child chain state. It bonds on the assertion with `newStakeOnNewAssertion`, like any proposer. On Arbitrum One the validator allowlist is off, so any account with the bond of {var:arbOneBaesStakeEth} WETH can post.

If nobody posts a rival assertion, the Rollup contract confirms this one when the challenge period ends, like any other.

## Detect the mismatch {#detect}

parts: fullnodes, validators
edges: same-state
code: nitro/bold/assertions/sync.go
cites: sync.go:287, 302, 350, 400, nitro/bold/challenge/types/mode.go:10
lane: parent
docs: [The watchtower strategy](/run-a-node/more-types/run-validator-node#the-watchtower-strategy)
summary: Validators compute the state themselves and find the mismatch.

Validators run the same state transition function as every full node. For each new assertion, a validator computes the state it expects after the parent assertion. It compares that state with the one the assertion claims. If they differ, the assertion is invalid.

What the validator does next depends on its mode. A validator in watchtower mode, the default on full nodes, logs a warning and does nothing onchain.

## Post the correct assertion {#counter-assertion}

parts: validators, rollup
edges: assert
code: nitro/bold/assertions/sync.go
cites: sync.go:399, 409, 485, nitro/bold/challenge/types/mode.go:28, nitro-contracts/src/rollup/Assertion.sol:91, nitro-contracts/src/rollup/RollupUserLogic.sol:219, 224
lane: parent
docs: [Opening challenges](/how-arbitrum-works/bold/bold-technical-deep-dive#opening-challenges)
summary: A defensive validator posts the correct assertion next to the wrong one, with a bond.

A validator in Defensive mode or higher posts the correct assertion, with its own bond. The new assertion builds on the same parent as the wrong one, so that parent now has two children.

Only one child of a parent can be confirmed and get its bond back. When the second child is created, the Rollup contract sends one bond to its `loserStakeEscrow` address.

## Bisect the dispute {#bisect}

parts: rollup, challenge
edges: dispute
code: nitro-contracts/src/challengeV2/EdgeChallengeManager.sol
cites: nitro/bold/challenge/types/mode.go:34, nitro/bold/assertions/sync.go:453, nitro/bold/challenge/challenges.go:63, nitro-contracts/src/challengeV2/EdgeChallengeManager.sol:197, 287, nitro-contracts/src/challengeV2/libraries/EdgeChallengeManagerLib.sol:142, 562, 571
lane: parent
docs: [Bisections](/how-arbitrum-works/bold/bold-technical-deep-dive#bisections)
summary: Validators bisect their claims on the challenge manager down to one execution step.

A validator in ResolveNodes or MakeNodes mode opens the challenge. It creates a block-level edge on the challenge manager. The edge claims the history of block hashes from the parent assertion to the validator's assertion. The contract accepts a block-level edge only for an assertion that has a rival.

Each side then bisects its edge at a fixed height. Each bisection halves the range in dispute, until the two sides disagree on one block. The same game then repeats at the big-step and small-step levels, until one execution step is left.

## Prove one step {#one-step-proof}

parts: challenge, rollup
edges: dispute
code: nitro-contracts/src/challengeV2/EdgeChallengeManager.sol
cites: EdgeChallengeManager.sol:394, nitro-contracts/src/challengeV2/libraries/EdgeChallengeManagerLib.sol:768, 799, 815, EdgeChallengeManager.sol:363, nitro-contracts/src/rollup/RollupUserLogic.sol:115, 122
lane: parent
docs: [One step proof](/how-arbitrum-works/bold/bold-technical-deep-dive#one-step-proof)
summary: The parent chain checks that one step, and the correct assertion wins the challenge.

At one execution step, a validator calls `confirmEdgeByOneStepProof`. The parent chain runs that single step in a contract and confirms the edge whose history matches the result. A one-step proof alone does not end the challenge. The honest branch then gathers unrivaled time until its top edge can be confirmed by time.

The Rollup contract confirms the correct assertion only as the claim of that winning edge. It also waits a grace period after the edge is confirmed: 14,400 parent chain blocks, about 48 hours, on Arbitrum One. The wrong assertion is never confirmed, so its bond is not refunded.
