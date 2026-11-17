# Phase 5 — Sepolia Deployment

> **Script:** `script/Deploy.s.sol` · **Output:** `deployments/sepolia.json`
> **Status:** 🟡 **READY to deploy — NOT broadcast yet.** Aap config review + `.env` set karne ke baad khud `--broadcast` karenge. Main ne koi transaction Sepolia par nahi bheji (aapke instruction ke mutabiq).

---

## 0. Naye terms

- **RPC URL** = Internet address jisse Foundry Sepolia node se baat karta hai (Alchemy/Infura deta hai).
- **Keystore** = Private key ka **encrypted** version (password se locked). Plaintext key kahin nahi.
- **Broadcast** = Transactions ko asli network par bhejna (gas lagti hai). Iske baghair sirf simulation.
- **Verify (Etherscan)** = Source code Etherscan par publish karna taake log "Read/Write Contract" dekh sakein.
- **Dry-run** = Deploy ko simulate karna (kuch bhejata nahi) — review ke liye.

---

## 1. Verified USDC address ✅

Circle ke **official docs** (developers.circle.com/stablecoins/usdc-on-test-networks) se confirm kiya:

> **Ethereum Sepolia USDC = `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`** (6 decimals)

Ye `.env.example` me as-is daal diya hai. Hardcoded-unverified nahi — officially verified.

---

## 2. Step-by-step setup (VS Code me) — SECRETS CHAT ME NAHI

### Step A — Sepolia RPC URL (Alchemy)
1. [alchemy.com](https://www.alchemy.com) par free account banao.
2. **Create App** → Chain: **Ethereum**, Network: **Sepolia**.
3. App → **API Key** → **HTTPS** URL copy karo (shape: `https://eth-sepolia.g.alchemy.com/v2/XXXX`).

### Step B — `.env` file banao
VS Code terminal me:
```bash
cp .env.example .env        # Git Bash
# ya PowerShell: Copy-Item .env.example .env
```
`.env` kholo aur bharo (ye file git me NAHI jati):
```bash
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<YOUR_KEY>
ETHERSCAN_API_KEY=<etherscan.io/myapikey se free key>
SEPOLIA_USDC_ADDRESS=0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
# PRIVATE_KEY ko KHALI chhodo — hum keystore use karenge (Step C)
```

### Step C — Secure keystore (private key plaintext nahi) 🔒
Ek **dev-only** wallet use karo (real mainnet paisa na ho). VS Code terminal me:
```bash
cast wallet import deployer --interactive
```
- Prompt par apni Sepolia dev-wallet ki **private key** paste karo (sirf yahan, ek dafa).
- Ek **password** set karo.
- Output: `deployer` keystore ban gaya. Ab deploy par `--account deployer` likhenge, key kahin plaintext nahi.

> MetaMask se private key kaise milti: MetaMask → Account → "Account details" → "Show private key" (password). **Behtareen:** ek naya account banao sirf is project ke liye.

Apna deployer address note karo (public, secret nahi):
```bash
cast wallet address --account deployer
# Output: 0xYourDeployerAddress...   <-- isay <ADDR> ke taur par use karenge
```

### Step D — Wallet funding (Sepolia test-ETH)
Deploy ke liye gas chahiye. Faucet se free lo:
- [sepoliafaucet.com](https://sepoliafaucet.com) (Alchemy) ya Google "Sepolia faucet".
- Apna deployer address daalo → thodi test-ETH aa jayegi (0.1–0.5 ETH kaafi).

Balance check:
```bash
cast balance <ADDR> --rpc-url sepolia --ether
# Output: e.g. 0.5   (ether me)
```

### Step E — `.env` safe hai confirm karo
```bash
git check-ignore .env        # output ".env" = safe (git ignore kar raha)
```

---

## 3. Deployment script samajh lo — `script/Deploy.s.sol`

> **UPDATE (Factory):** Deploy ab **NFTFactory ke through** hota hai. Factory + ownership ki tafseel: [`phase-5-factory.md`](phase-5-factory.md).

Ek hi script sab karta hai (sahi tarteeb):

| Step | Kya | Kyun |
|------|-----|------|
| 1 | `new NFTFactory()` | Factory deploy |
| 2 | `factory.createProject(Khalid params, verified USDC)` | Ek call me KHC + NFT + TokenToNFT deploy + connect + NFT ownership → TokenToNFT. token/t2n owner = deployer (creator). |
| 3 | `token.approve(t2n, 10,000e18)` + `depositKHCInventory(10,000e18)` | Creator (deployer) USDC buyers ke liye 10,000 KHC inventory supply |
| 4 | `addMetadataURIs([uri1, uri2])` | Creator approved IPFS metadata register |

> **Kyun inventory/metadata alag steps?** Factory ke paas KHC nahi hoti (poori supply creator ko), aur ye dono `onlyOwner` (owner = creator) hain. Isliye creator (= deployer, jo script chalata) ye khud karta hai — factory nahi.

Deploy ke baad script **addresses console par print** karta hai aur **`deployments/sepolia.json`** likhta hai.

> **Config badalna ho to:** inventory (`KHC_INVENTORY`) ya metadata URIs script me upar edit kar sakte ho. Rate (10 KHC/USDC) contract me default hai — chahein to deploy ke baad `cast send ... setRate` se badlo.

---

## 4. Commands — har ek ka matlab, input, expected output

### Pehle: build + test (deploy se pehle sab green?)
```bash
forge build
# Expected: "Compiler run successful!"  (script bhi compile hua)

forge test
# Expected: "64 tests passed, 0 failed"
```
✅ **Ye dono abhi chalaye — 64/64 pass, build successful.** (Neeche results.)

### Step 1 — DRY-RUN (simulate, kuch broadcast NAHI) — REVIEW ke liye
```bash
forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR>
```
- **Input:** `<ADDR>` = aapka deployer address (Step C se).
- **Hota kya hai:** Foundry poora deploy **simulate** karta hai (gas estimate, addresses predict). **Kuch asli nahi bhejta.**
- **Expected output:** Console par predicted addresses + "SIMULATION COMPLETE". Agar yahan error (e.g. USDC missing) aaye, abhi theek kar lo.

### Step 2 — REAL DEPLOY (broadcast + verify) — **SIRF review ke baad**
```bash
forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR> --broadcast --verify
```
- **Input:** keystore password (prompt par).
- **Hota kya hai:** Asli transactions Sepolia par (gas lagti), contracts deploy + Etherscan par verify.
- **Expected output:** Har deploy ka **tx hash**, final addresses, "ONCHAIN EXECUTION COMPLETE", aur verification "Pass". `deployments/sepolia.json` ban jati hai.

> ⚠️ `--broadcast` = asli paisa (test-ETH). Isse pehle dry-run aur config zaroor review karo. **Main ne ye step NAHI chalaya.**

---

## 5. Deploy ke baad — fill karne ke liye (abhi placeholder)

Deploy hone par ye table bharein (console/`sepolia.json`/Etherscan se):

| Contract | Address | Deploy Tx Hash | Etherscan |
|----------|---------|----------------|-----------|
| NFTFactory | `0x...` | `0x...` | https://sepolia.etherscan.io/address/0x... |
| KhalidToken (KHC) | `0x...` | `0x...` | https://sepolia.etherscan.io/address/0x... |
| KhalidNFT (KNFT) | `0x...` | `0x...` | https://sepolia.etherscan.io/address/0x... |
| TokenToNFT | `0x...` | `0x...` | https://sepolia.etherscan.io/address/0x... |
| USDC (existing) | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` | — | https://sepolia.etherscan.io/address/0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238 |

> **Status abhi: 🔴 NOT DEPLOYED** — jab tak `--broadcast` na chale aur upar tx hashes na bharein, ye deployed nahi. Main sirf tabhi "deployed" kahunga jab aap real tx/address do.

---

## 6. Manual testing with `cast` (deploy ke baad)

`<KHC>`, `<NFT>`, `<T2N>` = deployed addresses. `<ADDR>` = aapka wallet.

**Read checks (free, koi gas nahi):**
```bash
cast call <KHC> "name()(string)" --rpc-url sepolia                 # "Khalid Token"
cast call <KHC> "totalSupply()(uint256)" --rpc-url sepolia         # 1000000000000000000000000
cast call <NFT> "owner()(address)" --rpc-url sepolia               # <T2N>  (ownership transferred!)
cast call <T2N> "ownsNFTContract()(bool)" --rpc-url sepolia        # true
cast call <T2N> "nftPrice()(uint256)" --rpc-url sepolia            # 5000000000000000000
cast call <T2N> "khcPerUsdc()(uint256)" --rpc-url sepolia          # 10
cast call <T2N> "availableMetadata()(uint256)" --rpc-url sepolia   # 2
cast call <T2N> "khcInventory()(uint256)" --rpc-url sepolia        # 10000000000000000000000
```

**Full purchase flow (gas lagegi — wallet se):**
```bash
# 1. USDC approve (1 USDC = 1000000)
cast send <USDC> "approve(address,uint256)" <T2N> 1000000 --rpc-url sepolia --account deployer

# 2. Buy 10 KHC with 1 USDC
cast send <T2N> "buyTokensWithUSDC(uint256)" 1000000 --rpc-url sepolia --account deployer

# 3. KHC balance check (10 KHC aani chahiye)
cast call <KHC> "balanceOf(address)(uint256)" <ADDR> --rpc-url sepolia

# 4. Approve 5 KHC + buy NFT
cast send <KHC> "approve(address,uint256)" <T2N> 5000000000000000000 --rpc-url sepolia --account deployer
cast send <T2N> "buyNFT()" --rpc-url sepolia --account deployer

# 5. NFT ownership check (aapke paas NFT #1)
cast call <NFT> "ownerOf(uint256)(address)" 1 --rpc-url sepolia         # <ADDR>
cast call <NFT> "tokenURI(uint256)(string)" 1 --rpc-url sepolia         # ipfs://...
```

---

## 7. Test results (ACTUAL — pre-deploy)
```
forge build  → Compiler run successful!  (2 low-severity lint warnings, niche #9)
forge test   → 64 passed; 0 failed; 0 skipped
```

## 8. Common errors aur fixes
| Error | Fix |
|-------|-----|
| `SEPOLIA_USDC_ADDRESS missing` | `.env` me USDC address daalo |
| `insufficient funds for gas` | Deployer wallet me Sepolia test-ETH lo (faucet) |
| `No associated wallet / account not found` | `cast wallet import deployer` dubara; `--account deployer` sahi likho |
| Etherscan verify fail | `ETHERSCAN_API_KEY` `.env` me; solc 0.8.28 match (already pinned) |
| `.env` git me chala gaya | `git check-ignore .env` confirm; galti se commit ho to key rotate |

## 9. Security considerations
- 🔒 Private key **keystore** me encrypted — source/`.env`/chat me kabhi nahi.
- 🔒 `.env` git-ignored; sirf `.env.example` commit.
- ✅ **Verified** USDC address (Circle official), hardcoded-unverified nahi.
- ✅ Ownership transfer script me (admin ab free-mint nahi kar sakta).
- ✅ Dev-only wallet (mainnet funds nahi).
- ⚠️ **Lint warnings (informational, accepted):** `reentrancy-events` — event `safeMint`/external call ke baad emit hota. Risk nil kyunke `buyNFT` `nonReentrant` aur `safeMint` `onlyOwner`; tokenId mint ke baad hi milta. Standard pattern, code change nahi kiya.

## 10. Agle phase se pehle kya seekhna
- Deployed addresses + ABIs frontend me kaise use hote (Phase 6).
- MetaMask se read/write (ethers.js v6).
- Transaction status (pending/success/fail) UI me dikhana.

---

## ✅ Phase 5 Status: SCRIPT READY — awaiting your `.env` + review + `--broadcast`
Deploy aap karenge (secrets sirf aapke paas). Deploy ke baad addresses/tx hashes mujhe dein — main is doc + `README` me daal dunga aur `cast` se verify karenge.
