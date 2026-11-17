# Khalid NFT DApp — ERC20 + ERC721 + USDC Purchase (Foundry · Sepolia)

A full-stack Web3 DApp where users buy a custom **KHC** ERC20 token with **USDC**,
then spend **exactly 5 KHC** to auto-mint **1 unique NFT**. Built as a university
assignment with professional, security-first practices.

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
| 2 | `KhalidNFT.sol` (ERC721) + tests | ⏳ Awaiting approval |
| 3 | `TokenToNFT.sol` (5 KHC → 1 NFT) + ownership transfer + tests | ⬜ Not started |
| 4 | USDC → KHC purchase + treasury + tests | ⬜ Not started |
| 5 | Deploy to Sepolia + Etherscan verify | ⬜ Not started |
| 6 | React + Vite frontend DApp | ⬜ Not started |
| 7 | Backend / IPFS helper (only if needed) | ⬜ Not started |
| 8 | End-to-end multi-wallet testing | ⬜ Not started |

## Documentation (Roman Urdu + English terms)

Each phase has a beginner-friendly doc in [`docs/`](docs/).

## Security highlights

- Admin-only ERC20 minting · SafeERC20 transfers · ReentrancyGuard on purchases
- NFT ownership transferred to `TokenToNFT` (no admin free-mint bypass)
- Secrets via `.env` (git-ignored) or Foundry keystore — never in source or frontend
