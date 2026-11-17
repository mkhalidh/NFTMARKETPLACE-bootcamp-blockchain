# Khalid NFT DApp — ERC20 + ERC721 + USDC Purchase (Foundry · Sepolia)

A full-stack Web3 DApp where users buy a custom **KHC** ERC20 token with **USDC**,
then spend **exactly 5 KHC** to auto-mint **1 unique NFT**. Built as a university
assignment with professional, security-first practices.

> ### 📍 Status at a glance
> - **Phase 0–4 complete + Phase 5 deploy script ready** — all three contracts built, **64/64 local tests pass**, `script/Deploy.s.sol` compiles.
> - **🔴 NOT deployed to Sepolia yet.** The deploy script is ready but **not broadcast** — awaiting your `.env` (RPC, keystore, verified USDC) + review before `forge script --broadcast`. No contract address / tx hash exists yet.
> - ✅ Verified Circle Sepolia USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`.
> - Local Foundry tests need **no MetaMask / no RPC** — they run on a throwaway in-memory blockchain. See [`docs/phase-1-erc20.md`](docs/phase-1-erc20.md).

## Three custom smart contracts (and only three)

| Contract | Standard | Role |
|----------|----------|------|
| `KhalidToken.sol` (KHC) | ERC20 | Project token. Admin-only minting; standard transfer/approve. |
| `KhalidNFT.sol` | ERC721URIStorage + Ownable | NFT collection. Only its owner can mint. |
| `TokenToNFT.sol` | custom | **Owns** KhalidNFT. Sells KHC for USDC, and mints 1 NFT per 5 KHC. |

> USDC is the existing Circle test token on Sepolia — **not** a 4th custom contract.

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
| 5 | Deploy to Sepolia + Etherscan verify | 🟡 **Script ready** — awaiting your `.env` + `--broadcast` |
| 6 | React + Vite frontend DApp | ⬜ Not started |
| 7 | Backend / IPFS helper (only if needed) | ⬜ Not started |
| 8 | End-to-end multi-wallet testing | ⬜ Not started |

## Documentation (Roman Urdu + English terms)

Beginner-friendly docs in [`docs/`](docs/):

| Doc | Kya hai |
|-----|---------|
| [`docs/phase-0-setup.md`](docs/phase-0-setup.md) | Environment, Foundry setup, architecture diagram, command reference |
| [`docs/phase-1-erc20.md`](docs/phase-1-erc20.md) | KhalidToken (ERC20) — functions, tests, security |
| [`docs/phase-2-erc721.md`](docs/phase-2-erc721.md) | KhalidNFT (ERC721) — unique IDs, IPFS metadata, tests |
| [`docs/phase-3-token-to-nft.md`](docs/phase-3-token-to-nft.md) | TokenToNFT — 5 KHC → 1 NFT, SafeERC20, reentrancy, tests |
| [`docs/phase-4-usdc-purchases.md`](docs/phase-4-usdc-purchases.md) | USDC → KHC — decimals math, rate, inventory, treasury, tests |
| [`docs/phase-5-deployment.md`](docs/phase-5-deployment.md) | Sepolia deploy — RPC/keystore setup, deploy script, cast testing |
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
| `src/KhalidToken.sol` | 🟢 built + tested | ERC20 KHC token; 1,000,000 supply to admin; `onlyOwner` mint; 18 decimals. |
| `src/KhalidNFT.sol` | 🟢 built + tested | ERC721URIStorage NFT; unique IDs (1,2,3…); per-token IPFS URI; `onlyOwner` `safeMint`. |
| `src/TokenToNFT.sol` | 🟢 built + tested | Owns KhalidNFT. **Workflow A:** `buyTokensWithUSDC()` (1 USDC = 10 KHC, configurable, 6↔18 decimals). **Workflow B:** `buyNFT()` = 5 KHC → 1 NFT (admin-approved URIs). SafeERC20 + ReentrancyGuard; KHC inventory + USDC treasury withdraw. |
| `test/mocks/MockUSDC.sol` | 🟢 test-only | Mock USDC (6 decimals) for local tests; real Sepolia USDC used at deploy. |
| `test/KhalidToken.t.sol` | 🟢 14/14 pass | Foundry tests for KhalidToken on local EVM (no MetaMask needed). |
| `test/KhalidNFT.t.sol` | 🟢 16/16 pass | Foundry tests for KhalidNFT — mint auth, IDs, URIs, transfers, ownership. |
| `test/TokenToNFT.t.sol` | 🟢 34/34 pass | Foundry tests — NFT buy (18) + USDC buy/rate/inventory/treasury (16). |
| `foundry.toml` | ✅ | Foundry config: solc 0.8.28, remappings, RPC + Etherscan via env. |
| `remappings.txt` | ✅ | `@openzeppelin/...` → `lib/` import shortcuts. |
| `foundry.lock` / `.gitmodules` | ✅ | Lock library versions (OZ v5.7, forge-std v1.17). |
| `.env.example` | ✅ | Secrets template (copy → `.env`, fill real values, never commit). |
| `.gitignore` | ✅ | Ignores `.env`, `out/`, `cache/`, `node_modules/`; keeps `docs/`. |
| `docs/phase-0-setup.md` | 🟢 | Phase 0 full write-up (Roman Urdu). |
| `docs/phase-1-erc20.md` | 🟢 | Phase 1 full write-up (Roman Urdu). |
| `docs/project-files.md` | 🟢 | Per-file summary/abstract guide. |
| `script/Deploy.s.sol` | 🟡 ready | Deploys all 3 + ownership transfer + KHC inventory + metadata; writes `deployments/sepolia.json`. |
| `deployments/sepolia.example.json` | ✅ | Shape of the deployed-addresses JSON (real one written at deploy). |
| `lib/` | ✅ (external) | OpenZeppelin + forge-std — installed libraries, hamara code nahi. |

> 🔴 **Deployment:** Abhi tak koi contract Sepolia par deploy nahi hua (`broadcast/` folder nahi bana). Jab deploy hoga, address + tx hash + Etherscan link yahan add honge.
