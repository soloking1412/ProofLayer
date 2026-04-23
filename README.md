# ProofLayer

**Contact:** maheswar141203@gmail.com · Telegram [@maheswar1412](https://t.me/maheswar1412)

On-chain milestone escrow that releases funds when proof is verified — no managers, no lawyers, no trust required. Every completed milestone mints a soulbound credential to the builder's wallet.

**Deployed on Sepolia:**
- ProofLayerEscrow: [`0x0B3a4D23d5283A48bB637d73D07e32017045D86f`](https://sepolia.etherscan.io/address/0x0B3a4D23d5283A48bB637d73D07e32017045D86f)
- ProofCred (soulbound NFT): [`0xC0689E5E05424ae36fee7b12399081119099dA49`](https://sepolia.etherscan.io/address/0xC0689E5E05424ae36fee7b12399081119099dA49)

---

## Why this exists

I've personally delivered milestones under two funded grants — Arbitrum Stylus and Stacks Foundation. Both times, capital was held until a human reviewed my work. In both cases that review was a bottleneck: days of waiting for someone to check a GitHub Actions log that could have been verified in seconds with a hash comparison.

I've also been that human reviewer. I've audited 15+ protocols and signed off on work for other builders. The verification role adds friction on both ends without adding much real signal — especially when the deliverable is something concrete like a deployed contract, a passing test suite, or a CI run.

The pattern is always the same: builder finishes, funder needs to verify, someone has to coordinate. ProofLayer replaces that coordination with code.

---

## How it works

**Create a milestone.** The funder specifies a builder address, deadline, amount in ETH, and a spec (stored on IPFS). The spec hash goes on-chain. Funds lock in escrow in the same transaction.

**Builder submits proof.** When the work is done, the builder submits a proof hash — the `keccak256` of whatever artifact proves completion: a GitHub Actions run ID, a deployment transaction hash, an audit report hash. Anything with a deterministic string representation works.

**Verify and release.** Two paths:

- **AUTO**: The funder calls `verifyAuto` with the expected proof string. The contract compares hashes. If they match, funds transfer to the builder immediately.
- **PEER**: Any wallet can vouch via `votePeer`. When quorum is reached (1-of-N for MVP), funds release.

**Reputation mints automatically.** Every time `_release` runs, `ProofCred` mints a soulbound ERC-721 to the builder's wallet. The token contains the milestone ID, funder address, spec hash, ecosystem tag, and timestamp — all on-chain, no IPFS dependency for the credential itself. It cannot be transferred. It cannot be faked. It just exists at the address of the person who actually shipped.

---

## Contracts

### `ProofLayerEscrow.sol`

The core escrow. A `Milestone` struct tracks funder, builder, amount, deadline, spec hash, proof hash, verification mode, and status. Funds can only move in two directions: to the builder on successful verification, or back to the funder after a missed deadline.

Security: `ReentrancyGuard` on all fund-moving functions. Strict checks-effects-interactions — state updates happen before any external calls. Custom errors throughout (no string reverts). The `_release` function wraps the NFT mint in a `try/catch` so a failing credential contract never blocks payment.

### `ProofCred.sol`

Soulbound ERC-721 using OpenZeppelin v5. The `_update` hook is overridden at the base level, which means every possible transfer path — `transferFrom`, `safeTransferFrom`, approvals — all revert with `Soulbound()`. There's no way around it.

`tokenURI` returns a fully on-chain base64-encoded JSON object with an embedded SVG, generated at read time from stored credential metadata. No external URLs, no pinning dependencies. The credential is durable as long as Ethereum exists.

Only `ProofLayerEscrow` can call `mint`. The `setEscrow` function can only be called once — it reverts if the escrow address is already set.

---

## Tests

```bash
cd contracts
forge test -v
```

14 tests, all passing:

```
ProofLayerEscrow.t.sol
  test_CreateMilestone_StoresCorrectState
  test_CreateMilestone_RejectsZeroAmount
  test_SubmitProof_OnlyBuilder
  test_VerifyAuto_MatchingHash_ReleasesFunds
  test_VerifyAuto_WrongHash_Reverts
  test_VotePeer_ReachesQuorum_ReleasesFunds
  test_Refund_AfterDeadline_ReturnsFunds
  test_Refund_BeforeDeadline_Reverts
  test_Release_MintsNFTToBuilder
  test_DoubleVerify_Reverts

ProofCred.t.sol
  test_Mint_OnlyEscrow
  test_Transfer_Reverts
  test_TokenURI_ReturnsValidBase64JSON
  test_CredsOf_ReturnsAllTokensForAddress
```

---

## Frontend

Three pages, no backend:

- `/create` — Fund a milestone. Spec fields (title, deliverable, proof type, acceptance criteria) serialize to JSON, upload to IPFS via web3.storage, and the CID is hashed on-chain as the spec commitment.
- `/milestone/:id` — The working view for an active milestone. Builder submits proof. Funder verifies (AUTO) or any wallet vouches (PEER). Funder can reclaim after deadline. Status bar tracks the lifecycle.
- `/profile/:address` — Shareable credential gallery for any builder address. No wallet required to view. Each card links to the Etherscan token page.

```bash
cd frontend
npm install
npm run dev
```

Stack: Vite + React + TypeScript, wagmi v2, viem v2, Tailwind v4, `@tanstack/react-query`.

---

## Deploy your own

```bash
cd contracts
forge build

export PRIVATE_KEY=...
export SEPOLIA_RPC=...

forge script script/Deploy.s.sol \
  --rpc-url $SEPOLIA_RPC \
  --broadcast \
  --verify
```

The deploy script handles the wiring: ProofCred → ProofLayerEscrow(credAddr) → `setEscrow(escrowAddr)` in sequence. After deploy:

```bash
cd ../frontend
echo "VITE_ESCROW_ADDRESS=0x..." > .env.local
echo "VITE_PROOFCRED_ADDRESS=0x..." >> .env.local
npm run dev
```

---

## What's next

The MVP uses a quorum of 1 for PEER mode. The obvious path forward is configurable quorum with a staking requirement for peers — vouching should have skin in the game. AUTO mode currently requires the funder to hold the proof string off-chain; a ZK proof path would let verification happen without the funder ever needing to be online. The credential standard can be extended to carry trust scores across ecosystems once a critical mass of verified milestones exists.

None of that changes the core design. The primitives — escrow, proof hash, soulbound mint — are already on-chain and working.

---

## Repo structure

```
contracts/
  src/
    ProofLayerEscrow.sol
    ProofCred.sol
  test/
    ProofLayerEscrow.t.sol
    ProofCred.t.sol
  script/
    Deploy.s.sol
  foundry.toml

frontend/
  src/
    pages/
      CreateMilestone.tsx
      SubmitProof.tsx
      Profile.tsx
    hooks/
      useEscrow.ts
      useProofCred.ts
    abis/
      escrow.json
      proofcred.json
    App.tsx
    wagmi.ts
    contracts.ts
  vite.config.ts
  package.json
```
