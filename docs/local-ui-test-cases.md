# Local UI Test Cases — Frontend + Anvil (manual)

> **Maqsad:** Browser me (real MetaMask + local Anvil) poora flow manually test karna. Har test case ke **steps, input, expected output, aur ✅/❌** diye hain.

---

## 0. Setup (ek dafa)

**Terminals:**
```bash
# 1
anvil
# 2
forge script script/DeployLocal.s.sol --rpc-url http://127.0.0.1:8545 --broadcast \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
# 3
cd frontend && npm run dev     # http://localhost:5173
```
`frontend/.env`:
```
VITE_CHAIN_ID=31337
VITE_FACTORY_ADDRESS=<local.json ka NFTFactory>
VITE_USDC_ADDRESS=<local.json ka MockUSDC>
```

**MetaMask:**
- Network add: RPC `http://127.0.0.1:8545`, Chain ID `31337`, Symbol ETH.
- Accounts import (private keys):

| Role | Address | Private key (Anvil, public test) | Balance |
|------|---------|-----------------------------------|---------|
| **ADMIN** (your wallet) | `0x89516a81daF03bab6Ab8B770161729CC854267b0` | *(your own MetaMask account — already imported)* | 100,000 KHC · 100,000 USDC |
| **BUYER A** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` | 10,000 USDC |
| **BUYER B** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` | 10,000 USDC |

> **Note:** Khalid project ki ownership (KhalidToken + TokenToNFT) aapke account `0x8951…67b0` ko transfer kar di gayi hai, aur usme 100,000 KHC + 100,000 USDC de diye gaye. Is account se connect karke Khalid project khologe to **admin controls** dikhenge. (Anvil restart par ye reset ho jayega — dobara DeployLocal chalao.)

> ⚠️ Ye keys sirf **local Anvil** ke public test accounts hain. Real wallet me ye kabhi use mat karna.
> **"Review alert"** MetaMask ka localhost warning hai — koi app error nahi. Click → proceed → Confirm.

---

## Test Cases

### 🔌 TC-01 — Wallet connect + network
- **Steps:** App kholo → "Connect wallet" → MetaMask approve.
- **Expected:** Nav me address chip + green dot. Agar galat network → "Switch to Anvil" button dikhe, click → Anvil par aa jaye.
- **Result:** ⬜

### 🔎 TC-02 — Explore live data
- **Steps:** `/explore` kholo.
- **Expected:** "1 DEPLOYED" · "Khalid NFT Collection" · 5 KHC/NFT · rate 1 USDC = 10 KHC · minted count · token addr. Sab chain se live.
- **Result:** ⬜

### 📄 TC-03 — Project detail live data
- **Steps:** Project card click.
- **Expected:** NFT price 5 KHC, rate, minted/left, token inventory, 3 addresses, ownership schematic (You→KHC, Sale→mints→KNFT).
- **Result:** ⬜

### 🛡️ TC-04 — Admin controls sirf admin ko
- **Steps (A):** **ADMIN** account se connect → project kholo. → **Admin controls panel dikhe.**
- **Steps (B):** **BUYER A** par switch → wahi project. → **Admin panel GAYAB.**
- **Expected:** Admin controls sirf tab jab connected wallet = `sale.owner()`. (Connect karne se admin nahi bante.)
- **Result:** ⬜

### 💰 TC-05 — Buy KHC with USDC (BUYER A)
- **Pre:** Buyer A connected (10,000 USDC).
- **Steps:** Buy KHC panel → input **1** USDC → "Approve USDC" → MetaMask confirm → phir "Buy KHC" → confirm.
- **Input:** 1 USDC.
- **Expected:** Toast success. Buyer KHC +**10**; USDC −1 (→9,999). "You receive" = 10 KHC.
- **Result:** ⬜

### 💎 TC-06 — Mint NFT (BUYER A)
- **Pre:** Buyer A ke paas ≥5 KHC (TC-05 se).
- **Steps:** Mint panel → "Approve 5 KHC" → confirm → "Mint NFT" → confirm.
- **Input:** no params (price 5 KHC fixed).
- **Expected:** Toast success. Buyer ko **1 NFT**; KHC −5. "My NFTs" me naya NFT (KNFT #n). Minted count +1, "left" −1.
- **Result:** ⬜

### 🖼️ TC-07 — My NFTs
- **Steps:** Project page scroll → "My NFTs".
- **Expected:** Buyer ke owned NFTs dikhein ("N owned", KNFT #id, "Metadata on IPFS").
- **Result:** ⬜

### 📦 TC-08 — Admin: deposit inventory
- **Steps:** ADMIN connect → Admin controls → "Deposit token inventory" = **5000** → Approve → Deposit.
- **Expected:** Toast success. "Token inventory" badh kar dikhe.
- **Result:** ⬜

### 🏷️ TC-09 — Admin: register metadata
- **Steps:** Admin → "Register NFT metadata URIs" → ek line: `ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q` → "Register metadata".
- **Expected:** Toast success. "Minted · X left" me available badhe.
- **Result:** ⬜

### ⚙️ TC-10 — Admin: set rate
- **Steps:** Admin → "USDC → token rate" = **20** → "Update rate".
- **Expected:** Rate 1 USDC = 20 KHC. Buy panel quote double.
- **Result:** ⬜

### 🚫 TC-11 — Security: buyer admin nahi
- **Steps:** BUYER A par admin controls try (TC-04 B).
- **Expected:** Koi admin panel nahi; `deposit/withdraw/setRate` ka UI access nahi.
- **Result:** ⬜

### ⛔ TC-12 — Security: kam USDC
- **Steps:** Ek account jisme USDC 0 ho → Buy KHC try.
- **Expected:** "Not enough USDC" message; button disabled ya revert toast. Koi KHC nahi milta.
- **Result:** ⬜

### 🏭 TC-13 — Create project (dynamic ownership)
- **Steps:** Koi bhi account connect → `/create` → form bharo (naam/symbol/supply/price/rate) → "Deploy project" → confirm.
- **Input (example):** "Ali Token"/"ALT"/500000, "Ali NFTs"/"ANFT", price 3, rate 15.
- **Expected:** Success panel + 3 naye addresses. `/explore` me 2 projects. Naye project ka admin = **jis account ne banaya** (woh account project kholega to admin controls dikhein; dusre accounts ko nahi).
- **Result:** ⬜

### 🔗 TC-14 — Cross-project isolation
- **Steps:** Naye project (TC-13) aur Khalid project compare.
- **Expected:** Alag token/nft/sale addresses; alag admin; ek project ka token dusre me 0. ALT ka admin Khalid par admin nahi.
- **Result:** ⬜

### 🔁 TC-15 — Repeat purchase = exactly 1 NFT
- **Steps:** Buyer dobara buy KHC + mint.
- **Expected:** Har 5 KHC = exactly 1 naya NFT (incrementing id). Double mint nahi.
- **Result:** ⬜

### 🌐 TC-16 — Wrong network
- **Steps:** MetaMask ko Sepolia/Mainnet par switch karo.
- **Expected:** App "Switch to Anvil" dikhaye; actions tab tak blocked.
- **Result:** ⬜

---

## `cast` se cross-check (optional, terminal)
```bash
R="--rpc-url http://127.0.0.1:8545"
cast call <NFT> "ownerOf(uint256)(address)" 1 $R        # buyer
cast call <TokenToNFT> "owner()(address)" $R            # admin
cast call <TokenToNFT> "ownsNFTContract()(bool)" $R     # true
cast call <KhalidToken> "balanceOf(address)(uint256)" <buyer> $R
```

## Expected final state (sab pass hone par)
- Admin: project ka owner, KHC + USDC balances, admin controls accessible.
- Buyers: USDC se KHC, 5 KHC se 1 NFT, My NFTs me dikhe.
- Non-admin ko admin controls nahi.
- Har account apna project bana sakta (independent admin).

---
> Koi test fail ho (asli revert/galat behaviour) to us TC ka number + screenshot do — foran fix.
