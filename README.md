# Khalid NFT DApp — ERC20 + ERC721 + USDC Purchase (Foundry · Sepolia)

A full-stack Web3 DApp where users buy a custom **KHC** ERC20 token with **USDC**,
then spend **exactly 5 KHC** to auto-mint **1 unique NFT**. Built as a university
assignment with professional, security-first practices.

> ### 📍 Status at a glance
> - **Contracts (Phase 0–4 + Factory):** 4 contracts built, **90/90 local tests pass**, deploy script compiles.
> - **Frontend (Phase 6):** "The Foundry" React DApp in [`frontend/`](frontend/) — builds clean, responsive, reads live from Sepolia once configured.
> - **🔴 NOT deployed to Sepolia yet.** Deploy script ready but **not broadcast** — awaiting your `.env` (RPC, keystore, verified USDC). No contract address / tx hash / live URL exists yet.
> - ✅ Verified Circle Sepolia USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`.
> - Local Foundry tests need **no MetaMask / no RPC** — they run on a throwaway in-memory blockchain. See [`docs/phase-1-erc20.md`](docs/phase-1-erc20.md).

## Custom smart contracts

| Contract | Standard | Role |
|----------|----------|------|
| `NFTFactory.sol` | custom | **Deploys & wires a full project** (ERC20 + NFT + TokenToNFT) per call; on-chain project registry. |
| `KhalidToken.sol` | ERC20 | Project token (configurable name/symbol/supply). Admin-only minting; standard transfer/approve. |
| `KhalidNFT.sol` | ERC721URIStorage + Ownable | NFT collection (configurable name/symbol). Only its owner can mint. |
| `TokenToNFT.sol` | custom | **Owns** KhalidNFT. Sells the token for USDC, and mints 1 NFT per configurable price. |

> **Note:** A 4th contract (`NFTFactory`) was added per a later instructor requirement — the factory lets anyone launch an independent project (own token, NFT, price, rate, admin). USDC remains the existing Circle Sepolia token (not a custom contract).

## Tech stack

Solidity 0.8.28 · Foundry · OpenZeppelin v5.7 · Sepolia · ethers.js v6 · React + Vite · Tailwind · IPFS/Pinata · Etherscan

## Quick start

```bash
# 1. Secrets setup (copy template, then fill real values in .env — never commit it)
cp .env.example .env

# 2. Build & test
forge build
forge test
```

See [`docs/phase-0-setup.md`](docs/phase-0-setup.md) for full environment + architecture notes.

## 📊 Progress

| Phase | Deliverable | Status |
|-------|-------------|--------|
| 0 | Environment & architecture, Foundry setup | ✅ **Complete** |
| 1 | `KhalidToken.sol` (ERC20) + tests | ✅ **Complete** (14/14 tests pass) |
| 2 | `KhalidNFT.sol` (ERC721) + tests | ✅ **Complete** (16/16 tests pass) |
| 3 | `TokenToNFT.sol` (5 KHC → 1 NFT) + ownership transfer + tests | ✅ **Complete** (18/18 tests pass) |
| 4 | USDC → KHC purchase + treasury + tests | ✅ **Complete** (16/16 USDC tests pass) |
| 5-Factory | `NFTFactory.sol` — dynamic multi-project deployment + tests | ✅ **Complete** (24/24 tests pass) |
| 5 | Deploy to Sepolia + Etherscan verify | 🟡 **Script ready** (factory-based) — awaiting your `.env` + `--broadcast` |
| 6 | React + Vite frontend DApp ("The Foundry") | ✅ **Complete** (builds clean, responsive) |
| 7 | IPFS / metadata (no backend needed) | ✅ **Complete** (documented) |
| 8 | End-to-end testing + Vercel deploy | 🟡 **Procedure ready** — awaiting Sepolia deploy |

## Documentation (Roman Urdu + English terms)

Beginner-friendly docs in [`docs/`](docs/):

| Doc | Kya hai |
|-----|---------|
| [`docs/phase-0-setup.md`](docs/phase-0-setup.md) | Environment, Foundry setup, architecture diagram, command reference |
| [`docs/phase-1-erc20.md`](docs/phase-1-erc20.md) | KhalidToken (ERC20) — functions, tests, security |
| [`docs/phase-2-erc721.md`](docs/phase-2-erc721.md) | KhalidNFT (ERC721) — unique IDs, IPFS metadata, tests |
| [`docs/phase-3-token-to-nft.md`](docs/phase-3-token-to-nft.md) | TokenToNFT — 5 KHC → 1 NFT, SafeERC20, reentrancy, tests |
| [`docs/phase-4-usdc-purchases.md`](docs/phase-4-usdc-purchases.md) | USDC → KHC — decimals math, rate, inventory, treasury, tests |
| [`docs/phase-5-factory.md`](docs/phase-5-factory.md) | NFTFactory — dynamic deployment, msg.sender/ownership, multi-project, tests |
| [`docs/phase-5-deployment.md`](docs/phase-5-deployment.md) | Sepolia deploy — RPC/keystore setup, deploy script, cast testing |
| [`docs/phase-6-frontend.md`](docs/phase-6-frontend.md) | React frontend — design direction, pages, wallet, Vercel |
| [`docs/phase-6-local-anvil.md`](docs/phase-6-local-anvil.md) | Local dev — Anvil + MockUSDC, dynamic ownership, test workflow |
| [`docs/local-ui-test-cases.md`](docs/local-ui-test-cases.md) | Manual UI test cases (16) — steps, inputs, expected outputs |
| [`docs/phase-7-backend.md`](docs/phase-7-backend.md) | IPFS/Pinata metadata, on-chain vs off-chain, no-backend rationale |
| [`docs/phase-8-final-testing.md`](docs/phase-8-final-testing.md) | End-to-end test scenario + deploy checklist |
| [`docs/project-files.md`](docs/project-files.md) | **Har file ka ek-nazar summary/abstract** |

## Security highlights

- Admin-only ERC20 minting · SafeERC20 transfers · ReentrancyGuard on purchases
- NFT ownership transferred to `TokenToNFT` (no admin free-mint bypass)
- Secrets via `.env` (git-ignored) or Foundry keystore — never in source or frontend

---

## 📁 Project Files — Summary / Abstract

Ek nazar me har file kya karti hai (detail: [`docs/project-files.md`](docs/project-files.md)):

| File | Status | Abstract (ek line) |
|------|--------|--------------------|
| `src/NFTFactory.sol` | 🟢 built + tested | Deploys ERC20+NFT+TokenToNFT per `createProject()`, wires ownership, keeps a project registry. |
| `src/KhalidToken.sol` | 🟢 built + tested | ERC20 token; **configurable** name/symbol/supply; `onlyOwner` mint; 18 decimals. |
| `src/KhalidNFT.sol` | 🟢 built + tested | ERC721URIStorage NFT; **configurable** name/symbol; unique IDs; per-token IPFS URI; `onlyOwner` `safeMint`. |
| `src/TokenToNFT.sol` | 🟢 built + tested | Owns KhalidNFT. **Workflow A:** `buyTokensWithUSDC()` (1 USDC = 10 KHC, configurable, 6↔18 decimals). **Workflow B:** `buyNFT()` = configurable price (default 5 KHC) → 1 NFT (admin-approved URIs). SafeERC20 + ReentrancyGuard; KHC inventory + USDC treasury withdraw. |
| `test/mocks/MockUSDC.sol` | 🟢 test-only | Mock USDC (6 decimals) for local tests; real Sepolia USDC used at deploy. |
| `test/KhalidToken.t.sol` | 🟢 14/14 pass | Foundry tests for KhalidToken on local EVM (no MetaMask needed). |
| `test/KhalidNFT.t.sol` | 🟢 16/16 pass | Foundry tests for KhalidNFT — mint auth, IDs, URIs, transfers, ownership. |
| `test/TokenToNFT.t.sol` | 🟢 36/36 pass | Foundry tests — NFT buy (20) + USDC buy/rate/inventory/treasury (16). |
| `test/NFTFactory.t.sol` | 🟢 24/24 pass | Factory tests — deploy, naming, ownership, isolation, registry, USDC, invalid params. |
| `foundry.toml` | ✅ | Foundry config: solc 0.8.28, remappings, RPC + Etherscan via env. |
| `remappings.txt` | ✅ | `@openzeppelin/...` → `lib/` import shortcuts. |
| `foundry.lock` / `.gitmodules` | ✅ | Lock library versions (OZ v5.7, forge-std v1.17). |
| `.env.example` | ✅ | Secrets template (copy → `.env`, fill real values, never commit). |
| `.gitignore` | ✅ | Ignores `.env`, `out/`, `cache/`, `node_modules/`; keeps `docs/`. |
| `docs/phase-0-setup.md` | 🟢 | Phase 0 full write-up (Roman Urdu). |
| `docs/phase-1-erc20.md` | 🟢 | Phase 1 full write-up (Roman Urdu). |
| `docs/project-files.md` | 🟢 | Per-file summary/abstract guide. |
| `script/Deploy.s.sol` | 🟡 ready | Deploys NFTFactory → `createProject(Khalid)` → creator deposits KHC inventory + registers metadata; writes `deployments/sepolia.json`. |
| `deployments/sepolia.example.json` | ✅ | Shape of the deployed-addresses JSON (real one written at deploy). |
| `lib/` | ✅ (external) | OpenZeppelin + forge-std — installed libraries, hamara code nahi. |

> 🔴 **Deployment:** Abhi tak koi contract Sepolia par deploy nahi hua (`broadcast/` folder nahi bana). Jab deploy hoga, address + tx hash + Etherscan link yahan add honge.
