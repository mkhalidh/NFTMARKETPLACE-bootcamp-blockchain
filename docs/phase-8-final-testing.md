# Phase 8 — End-to-End Testing & Deployment

> **Status:** 🟡 **Procedure ready — abhi tak Sepolia par deploy / live test nahi hua** (aapke `.env` + `--broadcast` ka intezaar). Ye phase woh exact steps deta hai jo deploy ke baad aap (ya hum saath me) chalayenge. Main koi jhooti result nahi likh raha — niche jagah khali hai asli values ke liye.

---

## 0. Pehle kya chahiye (prerequisites)
- `.env` set (Phase 5): `SEPOLIA_RPC_URL`, keystore (`cast wallet import deployer`), `ETHERSCAN_API_KEY`, verified `SEPOLIA_USDC_ADDRESS`.
- Dev wallet me Sepolia test-ETH (gas).
- Thoda **Sepolia USDC** test ke liye (Circle faucet: [faucet.circle.com](https://faucet.circle.com) → Ethereum Sepolia).
- Do wallets (User A, User B) test ke liye — alag MetaMask accounts.

---

## 1. Deploy (Phase 5 script)
```bash
forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR> --broadcast --verify
```
Output se `deployments/sepolia.json` banega (NFTFactory + creator + token/nft/sale). Niche table bharein:

| Contract | Address | Etherscan |
|----------|---------|-----------|
| NFTFactory | `0x…` | sepolia.etherscan.io/address/0x… |
| KhalidToken | `0x…` | … |
| KhalidNFT | `0x…` | … |
| TokenToNFT | `0x…` | … |

## 2. Frontend ko addresses do + Vercel deploy
```bash
cd frontend
# .env me:  VITE_FACTORY_ADDRESS=<NFTFactory address>
```
Vercel: repo import → root `frontend` → env vars (VITE_FACTORY_ADDRESS, VITE_USDC_ADDRESS, VITE_CHAIN_ID) → Deploy. Live URL yahan likhein: `_______________`.

## 3. Full E2E scenario (do users)
Checklist — har step ke baad ✅/❌:

| # | Step | Expected | Result |
|---|------|----------|--------|
| 1 | Admin deploy (script) | 4 contracts live; NFT owner = TokenToNFT | ⬜ |
| 2 | Admin: KHC inventory deposit + metadata register (script ya admin panel) | inventory > 0, availableMetadata = N | ⬜ |
| 3 | User A MetaMask connect (Sepolia) | address + balances dikhein | ⬜ |
| 4 | User A: approve USDC → buy KHC (e.g. 1 USDC) | +10 KHC, −1 USDC | ⬜ |
| 5 | User A: approve 5 KHC → Mint NFT | NFT #1 User A ko; −5 KHC | ⬜ |
| 6 | User B: repeat | NFT #2 User B ko | ⬜ |
| 7 | ownerOf(1)=A, ownerOf(2)=B | correct | ⬜ |
| 8 | Unauthorized direct mint (nft.safeMint) | revert (only TokenToNFT) | ⬜ |
| 9 | Repeat buy exactly 1 NFT each | ids increment, no double | ⬜ |
| 10 | Frontend images/metadata | NFT image gallery me dikhe | ⬜ |
| 11 | Etherscan par tx verify | tx hashes mil jayein | ⬜ |
| 12 | Create: User A naya project banaye (factory) | new token/nft/sale; owner = A | ⬜ |

## 4. `cast` quick verification (reads — free)
```bash
cast call <NFT> "owner()(address)" --rpc-url sepolia            # = <TokenToNFT>
cast call <TokenToNFT> "ownsNFTContract()(bool)" --rpc-url sepolia   # true
cast call <TokenToNFT> "nftPrice()(uint256)" --rpc-url sepolia       # 5000000000000000000
cast call <NFT> "ownerOf(uint256)(address)" 1 --rpc-url sepolia      # User A
cast call <NFT> "tokenURI(uint256)(string)" 1 --rpc-url sepolia      # ipfs://...
```

## 5. Results (deploy ke baad bharein — ABHI KHALI)
- Deploy tx: `__________`
- User A buy-KHC tx: `__________`
- User A mint-NFT tx: `__________`
- User B mint-NFT tx: `__________`
- Live frontend URL: `__________`
- Screenshots: `docs/screenshots/` (optional)

## 6. Security re-check (deploy ke baad)
- [ ] `nft.owner() == TokenToNFT` (admin free-mint nahi kar sakta)
- [ ] Bina payment NFT nahi milti (allowance/balance kam → revert)
- [ ] Har 5 KHC = exactly 1 NFT
- [ ] Factory kisi project ki owner nahi
- [ ] `.env` / keys kabhi commit nahi huye
- [ ] Frontend me koi secret nahi (`VITE_` sirf public)

---

## ✅ Phase 8 Status: PROCEDURE READY — awaiting your deploy to fill real results
Deploy ke baad values mujhe dein; main tables bhar dunga aur `cast` se live verify karenge.
