# Local Development — Anvil + MockUSDC (Dynamic Ownership)

> **Maqsad:** Wahi poora business workflow, bas **local Anvil (chain 31337)** par aur **MockUSDC** ke sath test karna — Sepolia/gas ke baghair. Contracts aur Foundry tests **bilkul unchanged** (90/90 abhi bhi pass). Deploy Sepolia/Vercel par abhi nahi.

---

## 0. Naye terms
- **Anvil** = Foundry ka local test blockchain (RAM me, instant, free). `anvil` command se chalta, 10 ready wallets deta (ETH ke sath).
- **MockUSDC** = Asli USDC jaisa test token (6 decimals) jo hum local par deploy karte (Anvil par Circle ka USDC nahi hota).
- **Dynamic ownership** = Owner frontend me hardcode nahi; jo wallet connect karke `createProject()` call karta, wahi (msg.sender) owner banta.
- **`msg.sender`** = Jis wallet ne function call kiya uska address.

---

## 1. Ownership kaise assign hoti hai (dynamic, connected wallet se)

Jab aap MetaMask connect karke **"Create Project"** dabate ho:
1. Frontend aapka **connected address** `ethers.js` se parhta hai (hardcoded nahi).
2. `NFTFactory.createProject()` me **`msg.sender` = aapka wallet** = `creator`.
3. Factory ye assign karti hai:

| Contract | Owner | Kaise |
|----------|-------|-------|
| **ERC20 (token)** | **creator (aap)** | `new KhalidToken(creator, ...)` — poori supply bhi creator ko mint |
| **TokenToNFT (sale)** | **creator (aap)** | `new TokenToNFT(creator, ...)` |
| **ERC721 (NFT)** | **TokenToNFT** | factory pehle khud owner banti, phir `nft.transferOwnership(t2n)` |
| **NFTFactory** | **kuch nahi** | factory kisi project ki owner nahi rehti |

> **Frontend proof:** Admin controls **sirf tab** dikhte hain jab aapka connected wallet us project ke **on-chain `owner()`** se match kare (`TokenToNFT.owner()`). Sirf connect karne se koi existing project ka admin nahi banta. (code: `isAdmin = account === sale.owner()`)

---

## 2. Token distribution (kaun ko kya milta)

- **Creator (account[0]):** deploy par **1,000,000 KHC** (poori initial supply) iske wallet me.
- **Creator (account[0]) USDC:** local deploy usay **100,000 MockUSDC** deta hai — admin khud bhi USDC se KHC kharid kar poora buyer flow test kar sakta hai.
- **Buyers (account[1..3]):** local deploy unhe **10,000 MockUSDC** deta (test ke liye).
- **TokenToNFT (sale):** creator isme **10,000 KHC inventory** deposit karta (USDC buyers ko bechne ke liye).

---

## 3. Local setup — step by step

### Step 1 — Anvil chalao (ek terminal)
```bash
anvil
```
Ye 10 accounts + unki private keys print karega. **Account[0]** = default deployer/admin.
- account[0]: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- account[1]: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- account[2]: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`

### Step 2 — Local deploy (doosra terminal)
```bash
forge script script/DeployLocal.s.sol --rpc-url http://127.0.0.1:8545 --broadcast \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```
> Ye key Anvil account[0] ki **public test key** hai — sirf local, bilkul safe. Real wallet ki key kabhi mat daalna.

**Output:** `deployments/local.json` banega — NFTFactory, MockUSDC, KhalidToken, KhalidNFT, TokenToNFT ke addresses.

### Step 3 — Frontend ko addresses do
```bash
cd frontend && cp .env.example .env
```
`.env` me (local.json se copy karke):
```bash
VITE_CHAIN_ID=31337
VITE_FACTORY_ADDRESS=<local.json ka NFTFactory>
VITE_USDC_ADDRESS=<local.json ka MockUSDC>
```
```bash
npm run dev     # http://localhost:5173
```

### Step 4 — MetaMask setup
1. **Network add:** MetaMask → Add Network → RPC `http://127.0.0.1:8545`, Chain ID **31337**, Symbol ETH. (App "Switch to Anvil" button bhi deta hai.)
2. **Accounts import:** Anvil ki account[0] (admin) aur account[1] (buyer) ki private keys MetaMask me import karo (Import Account).

---

## 4. Full test workflow (do accounts) — example

### Admin flow (account[0] = Khalid)
1. MetaMask me **account[0]** select → app par connect.
2. Khalid project pehle se deployed hai (deploy script ne banaya). `/explore` par dikhega.
3. Project kholo → **Admin controls** dikhenge (kyunke `owner() == account[0]`).
   - Inventory already deposited (10,000 KHC), metadata registered (2 URIs) — script ne kar diya.
4. **Input:** `token.balanceOf(account0)` → **Expected:** ~990,000 KHC (1,000,000 − 10,000 inventory).

### Buyer flow (account[1] = Ali)
1. MetaMask me **account[1]** switch → app reconnect.
2. Project kholo → ab **admin controls GAYAB** (kyunke owner nahi) ✅ — sirf Buy panels.
3. **Buy KHC:** Approve 1 USDC → Buy.
   - **Input:** 1 USDC (`1,000,000` raw). **Expected:** +10 KHC (rate 1 USDC = 10 KHC). Ali USDC 10,000 → 9,999.
4. **Mint NFT:** Approve 5 KHC → Mint NFT.
   - **Input:** no params (price 5 KHC fixed). **Expected:** Ali ko NFT #1; Ali KHC 10 → 5.
5. **Verify:** `nft.ownerOf(1) == account[1]`. ✅

### account[2] (Ahmed) repeat → NFT #2. Har 5 KHC = exactly 1 NFT.

### Alag project banana (dynamic ownership proof)
- account[1] (Ali) khud **"Create Project"** kare → naya token/nft/sale, jinka owner **Ali** (account[1]). Khalid project se bilkul independent. Ali, Khalid ke token par admin nahi; Khalid, Ali ke token par admin nahi. ✅

---

## 5. `cast` se verify (local)
```bash
cast call <TokenToNFT> "owner()(address)" --rpc-url http://127.0.0.1:8545      # = account[0]
cast call <KhalidNFT> "owner()(address)"  --rpc-url http://127.0.0.1:8545      # = <TokenToNFT>
cast call <TokenToNFT> "ownsNFTContract()(bool)" --rpc-url http://127.0.0.1:8545  # true
cast call <KhalidToken> "balanceOf(address)(uint256)" 0xf39F...2266 --rpc-url http://127.0.0.1:8545
```

## 6. Security (unchanged — local par bhi)
- ✅ Admin controls sirf real `owner()` match par (connect karne se admin nahi bante).
- ✅ Factory kisi project ki owner nahi.
- ✅ User doosre project ka token mint nahi kar sakta; NFT bina 5 KHC payment ke nahi milti.
- ✅ Frontend me koi private key/secret nahi; Anvil key sirf CLI par (public test key).
- ✅ SafeERC20 + ReentrancyGuard + atomic revert — sab waise ke waise.

## 7. Common errors
| Error | Fix |
|-------|-----|
| "Switch to Anvil" button | MetaMask Anvil network (31337) par switch |
| Buyer ke paas USDC 0 | Deploy script ne account[1..3] ko diya; wahi accounts use karo, ya MockUSDC.mint() call karo |
| "Factory address not set" | `.env` me `VITE_FACTORY_ADDRESS` (local.json se) daalo, dev server restart |
| Anvil restart ke baad addresses badal gaye | Anvil reset hone par dobara deploy + `.env` update |

---

## ✅ Local Anvil + MockUSDC ready — dynamic connected-wallet ownership, contracts/tests unchanged (90/90)
Sepolia/Vercel par deploy **abhi nahi** (aapke kehne par baad me).
