# Phase 0 — Environment & Architecture Setup

> **Project:** Khalid NFT DApp — ERC20 (KHC) + ERC721 (NFT) + TokenToNFT + USDC payments
> **Stack:** Foundry • OpenZeppelin v5 • Solidity 0.8.28 • Sepolia Testnet • React/Vite (later) • ethers.js v6
> **Is phase ka maqsad:** Coding shuru karne se pehle environment ready karna, architecture samajhna, aur foundation set karna.

---

## 0. Pehle zaroori Definitions (beginner-friendly)

Naye technical terms ko foran define karte hain:

- **Foundry** = Solidity ke liye ek tezz development toolkit. Isme `forge` (compile + test + deploy), `cast` (blockchain se baat karna), aur `anvil` (local test blockchain) aate hain.
- **Smart Contract** = Blockchain par chalne wala program. Ek dafa deploy ho jaye to code change nahi hota (immutable).
- **ERC20** = Fungible token ka standard (jaise currency — har token barabar). Hamara KHC isi standard par hai.
- **ERC721** = NFT standard (har token *unique* — ek dusre se mukhtalif). Hamara NFT isi par hai.
- **OpenZeppelin (OZ)** = Audited, battle-tested Solidity contracts ki library. Hum isi ke upar apne contracts banayenge taake security bugs se bachein.
- **Sepolia** = Ethereum ka ek public **testnet** (test blockchain). Yahan ka ETH free hota hai (faucet se), real paisa nahi.
- **RPC (Remote Procedure Call) URL** = Ek internet address jiske zariye hamara code blockchain node se baat karta hai (balance parhna, transaction bhejna). Alchemy/Infura ye URL dete hain.
- **MetaMask** = Browser wallet. User ki private key sambhalta hai aur transactions sign karta hai.
- **USDC** = Ek stablecoin (1 USDC ≈ 1 USD). Sepolia par Circle ka test USDC maujood hai (6 decimals).

---

## 1. Kya banaya (What we built)

Phase 0 me humne **koi smart contract abhi nahi likha**. Iski jagah humne:

1. Installed tools ki versions verify ki (forge, cast, node, npm, git).
2. Pehले se maujood project folder inspect kiya (khali tha → greenfield start).
3. Foundry project scaffold banaya (`forge init`).
4. OpenZeppelin Contracts v5 install ki.
5. `foundry.toml` configure kiya (compiler version, remappings, RPC, Etherscan).
6. `.env.example` + `.gitignore` banaye (secrets safe rakhne ke liye).
7. Professional folder structure set ki (`docs/`, `deployments/`).
8. End-to-end smoke test se confirm kiya ke OZ imports + solc 0.8.28 compile hote hain.
9. Architecture diagram (Mermaid) aur requirements breakdown document kiya.

## 2. Kyun banaya (Why)

Agar environment pehle se theek na ho, to aage har phase me errors aate hain (galat compiler, missing library, leaked secrets). Phase 0 ek strong, secure foundation deta hai jis par baaki 8 phases aaram se khade ho sakein.

## 3. Konsi requirement solve karti hai

Assignment ki **"PHASE 0 — Environment & Architecture"** requirement. Ye instructor ki mandatory setup requirement hai.

---

## 4. Verified Environment (actual results)

Ye values is machine par **actually** check ki gayi hain (invent nahi ki gayi):

| Tool | Status | Version |
|------|--------|---------|
| Foundry (`forge`) | ✅ Installed | **1.9.0** (at `C:\Users\<you>\.foundry\bin`) |
| `cast` / `anvil` | ✅ Installed | same toolchain |
| Node.js | ✅ Installed | **v22.15.0** |
| npm | ✅ Installed | **10.9.2** |
| git | ✅ Installed | **2.45.1.windows.1** |
| OpenZeppelin Contracts | ✅ Installed | **v5.7.0** |
| forge-std (test helpers) | ✅ Installed | **v1.17.0** |
| Solidity compiler | ✅ Working | **0.8.28** (auto-downloaded by Foundry) |

> **Note (PATH):** Agar kabhi terminal me `forge: command not found` aaye, iska matlab Foundry PATH me nahi hai. Fix:
> - Git Bash / normal terminal me foundry khud PATH me hota hai.
> - Ya manually: `export PATH="$HOME/.foundry/bin:$PATH"` (Git Bash) — iske baad `forge --version` chalao.

---

## 5. Project Folder Structure (banaya gaya)

```text
NFT_MARKETPLACE(T3)/
├── foundry.toml          # Foundry ka main config (compiler, remappings, RPC, etherscan)
├── remappings.txt        # Import shortcuts (@openzeppelin/... → lib/...)
├── .env.example          # Secrets ka TEMPLATE (commit hota hai, real .env nahi)
├── .gitignore            # Konsi files git me na jayein (.env, out/, node_modules…)
├── .gitmodules           # Git submodules (forge-std, openzeppelin-contracts)
├── README.md             # Root progress tracker
├── lib/                  # Installed libraries (OZ + forge-std) — git submodules
│   ├── openzeppelin-contracts/
│   └── forge-std/
├── src/                  # HAMARE smart contracts yahan aayenge (Phase 1-4)
│   ├── KhalidToken.sol   # (Phase 1)
│   ├── KhalidNFT.sol     # (Phase 2)
│   └── TokenToNFT.sol    # (Phase 3-4)
├── test/                 # Foundry tests (.t.sol) — har phase ke tests
├── script/               # Deployment scripts (.s.sol) — Phase 5
├── deployments/          # Deployed addresses JSON (Phase 5)
├── docs/                 # Ye documentation files (phase-0 ... phase-8)
└── frontend/             # React + Vite DApp (Phase 6) — abhi nahi banaya
```

> Template ki `Counter.sol`, `Counter.t.sol`, `Counter.s.sol` (jo `forge init` deta hai) humne **delete** kar di — kyunke unki zaroorat nahi.

---

## 6. System Architecture (Mermaid Diagram)

Ye poore system ka blueprint hai. Yehi hum 8 phases me banayenge:

```mermaid
graph TD
    subgraph User["👤 User (Browser)"]
        MM[MetaMask Wallet]
        FE[React + Vite Frontend<br/>ethers.js v6]
    end

    subgraph Sepolia["⛓️ Sepolia Testnet (Smart Contracts)"]
        USDC[("USDC Token<br/>(existing, Circle)<br/>6 decimals")]
        KHC["KhalidToken (KHC)<br/>ERC20 • 18 decimals<br/>Admin-only mint"]
        NFT["KhalidNFT<br/>ERC721URIStorage<br/>Only owner mints"]
        T2N["TokenToNFT<br/>• Sells KHC for USDC<br/>• Buys NFT for 5 KHC<br/>• OWNS KhalidNFT"]
    end

    subgraph Storage["📦 Off-chain"]
        IPFS[(IPFS / Pinata<br/>NFT image + metadata JSON)]
    end

    FE <--> MM
    MM -->|"1. approve USDC"| USDC
    MM -->|"2. buyTokens() → get KHC"| T2N
    MM -->|"3. approve 5 KHC"| KHC
    MM -->|"4. buyNFT()"| T2N

    T2N -->|"transferFrom USDC"| USDC
    T2N -->|"send KHC inventory"| KHC
    T2N -->|"owns + mints"| NFT
    NFT -.->|"tokenURI points to"| IPFS
    FE -.->|"read NFT image"| IPFS

    style T2N fill:#2a4d8f,color:#fff
    style KHC fill:#1f6f54,color:#fff
    style NFT fill:#7a3b8f,color:#fff
```

### Workflow (asaan alfaaz me)

Teen example accounts se samjho:
- **Account 1 = Admin (Khalid)** — tokens banata hai, inventory supply karta hai.
- **Account 2 = Ali** — ek buyer.
- **Account 3 = Ahmed** — doosra buyer.

1. **Admin** KHC tokens mint karta hai aur TokenToNFT contract ko inventory deta hai.
2. **Ali** apna USDC `approve` karta hai, phir `buyTokens()` call karke KHC khareedta hai.
3. **Ali** 5 KHC `approve` karta hai, phir `buyNFT()` call karta hai.
4. Contract 5 KHC le leta hai aur **ek naya NFT** mint karke Ali ko de deta hai (NFT #1).
5. **Ahmed** yehi process repeat karta hai → usko NFT #2 milta hai.
6. Har 5-KHC purchase = exactly 1 naya unique NFT. Payment fail → poora transaction **revert**.

---

## 7. Mandatory vs Additional Requirements (clear farq)

Instructor ne 2 cheezein di hain — mandatory assignment aur ek verbal extra feature:

| # | Requirement | Type |
|---|-------------|------|
| 1 | 3 custom contracts: ERC20, ERC721, TokenToNFT | 🟥 **Mandatory** |
| 2 | ERC20: admin-only mint, standard transfer/approve | 🟥 **Mandatory** |
| 3 | ERC721: unique token IDs, IPFS metadata, only-owner mint | 🟥 **Mandatory** |
| 4 | TokenToNFT **owns** the ERC721 (ownership transfer) | 🟥 **Mandatory** |
| 5 | 5 KHC → 1 NFT, auto-mint, revert on failure, no free mint | 🟥 **Mandatory** |
| 6 | Foundry tests for har contract | 🟥 **Mandatory** |
| 7 | Deploy to **real Sepolia** + Etherscan verify | 🟥 **Mandatory** |
| 8 | **USDC → KHC purchase** flow (buy KHC with USDC) | 🟦 **Additional (verbal)** |
| 9 | USDC treasury + admin withdrawals | 🟦 **Additional (verbal)** |
| 10 | React frontend DApp (Phase 6) | 🟦 **Additional** |
| 11 | Backend/IPFS helper | 🟦 **Optional (only if needed)** |

**Design decision:** USDC feature ko hum **alag 4th contract banaye baghair**, `TokenToNFT.sol` ke andar hi add karenge (ye hi instructor ki preferred approach hai — exactly 3 custom contracts).

---

## 8. Foundry Commands — har ek ka matlab (IMPORTANT)

Assignment me inhe explain karna zaroori tha:

| Command | Kya karta hai | Blockchain chahiye? |
|---------|---------------|---------------------|
| `forge build` | Contracts ko **compile** karta hai (Solidity → EVM bytecode). Sirf check: code sahi likha hai? | ❌ Nahi |
| `forge test` | `test/` folder ke tests ko ek **local in-memory EVM** par chalata hai. Super fast. | ❌ Nahi (local virtual EVM) |
| **Sepolia fork test** | `forge test --fork-url sepolia` — Sepolia ki **real state ko copy (fork)** karke locally test chalata hai. Real USDC jaise contracts ke sath test karne ke liye. Sepolia par kuch likhta nahi. | ⚠️ RPC URL chahiye (read-only) |
| `forge script` | Deployment script ko **simulate** karta hai (dry-run). Kuch broadcast nahi hota — sirf dekhta hai kya hoga. | ⚠️ RPC optional |
| `forge script --broadcast` | Wahi script, magar ab **real transactions Sepolia par bhejta hai** (actual deploy). Gas lagti hai. | ✅ Haan + signing key |
| `cast` | Chhoti-chhoti blockchain queries/commands. Jaise `cast balance <addr>`, `cast call <contract> "owner()"`, `cast send ...`. | ✅ Read ke liye RPC, write ke liye key |

**Yaad rakho:** Hum **Anvil/Ganache ko apni app blockchain ke taur par use NAHI** karenge (aapki requirement). `forge test` ka local EVM aur Sepolia fork sirf *testing* ke liye theek hai — persistent server nahi chalana.

---

## 9. RPC connection reuse — MetaMask har project me alag kyun nahi?

Ye ek common confusion hai, clear karte hain:

- **MetaMask** aur **Foundry** do **alag clients** hain jo **same Sepolia network** se baat karte hain.
- Sepolia ek hi public blockchain hai. Uska network ID (chain ID) = **11155111**. Ye kabhi change nahi hota.
- MetaMask me aap Sepolia ek dafa add karte ho → ye **har DApp** ke liye kaam karta hai. Har naye project ke liye dubara add karne ki zaroorat nahi.
- Foundry apna RPC URL `SEPOLIA_RPC_URL` env var se parhta hai. Ye bhi **reusable** hai — ek Alchemy/Infura key aap kitne bhi projects me use kar sakte ho.
- **Khula raaz:** `ETHERSCAN_API_KEY` ya purana `VERCEL_OIDC_TOKEN` hone ka matlab ye **nahi** ke MetaMask/Foundry khud-ba-khud Sepolia se connected hain. RPC URL aur signing key alag se chahiye hote hain.

---

## 10. Secrets ko safe rakhna (Security)

- **`.env` file kabhi git me commit nahi hoti** (`.gitignore` me hai). Sirf `.env.example` (khali template) commit hoti hai.
- Private key chat me kabhi paste nahi karni. Niche do tareeqe hain:

### Tareeqa A — PRIVATE_KEY env var (simple, dev ke liye)
`.env` me ek **dev-only** wallet ki key daalo (jisme real mainnet paisa na ho).

### Tareeqa B — Foundry keystore (ZYADA SAFE, recommended) 🔒
Key ko encrypted form me store karo, plaintext kahin nahi:
```bash
cast wallet import deployer --interactive
# → private key paste karo (sirf ek dafa), ek password set karo
# Phir deploy aise:  forge script ... --account deployer --broadcast
```
Isme `.env` me PRIVATE_KEY likhne ki zaroorat hi nahi — zyada mehfooz.

---

## 11. Commands to run (jo humne chalaye)

```bash
# 1. Versions check
forge --version ; cast --version ; node --version ; npm --version ; git --version

# 2. Foundry project banaya (khali folder me)
forge init . --no-commit

# 3. OpenZeppelin install
forge install OpenZeppelin/openzeppelin-contracts --no-commit

# 4. Compile verify
forge build          # → "Compiler run successful!" (smoke test ke sath)
```

---

## 12. Test / Verification Results (actual)

| Check | Result |
|-------|--------|
| `forge init` | ✅ Initialized (forge-std v1.17.0) |
| `forge install openzeppelin` | ✅ Installed v5.7.0 |
| `forge build` (empty) | ✅ "Nothing to compile" (config valid) |
| Smoke test (OZ ERC20 + Ownable import) | ✅ "Compiler run successful!" solc 0.8.28 |

---

## 13. Common errors aur unke fixes

| Error | Wajah | Fix |
|-------|-------|-----|
| `forge: command not found` | PATH me foundry nahi | `export PATH="$HOME/.foundry/bin:$PATH"` ya terminal restart |
| `Source "@openzeppelin/..." not found` | Remapping missing | `foundry.toml` + `remappings.txt` me `@openzeppelin/contracts/=lib/openzeppelin-contracts/contracts/` |
| `Ownable: no constructor arguments` (OZ v5) | OZ v5 me `Ownable` ko owner address chahiye | `Ownable(msg.sender)` likho constructor me |
| `.env` git me chala gaya | `.gitignore` galat | Confirm `.env` ignored hai; agar commit ho gaya to key rotate karo |
| Etherscan verify fail | Compiler version mismatch | `foundry.toml` me jo `solc` pin hai wahi version Etherscan ko do |

---

## 14. Security considerations (Phase 0)

- ✅ `.env` git-ignored; sirf `.env.example` template commit hoti hai.
- ✅ Keystore (Tareeqa B) private key ko plaintext me rakhne se bachata hai.
- ✅ Compiler version **pin** (0.8.28) — reproducible builds + clean Etherscan verification.
- ✅ Dev-only wallet use karo (mainnet funds wali wallet nahi).
- ⚠️ USDC address ko Phase 4 se pehle Circle official docs se **verify** karna hai.

---

## 15. Missing config (user se chahiye)

Deployment (Phase 5) se pehle ye non-secret decisions aur secret values chahiye honge. **Abhi chat me koi secret mat bhejna** — sirf `.env` me daalna. Non-secret decisions niche pooche gaye hain (main message dekho):

1. **KHC token:** naam, symbol (default: "Khalid Token" / "KHC"), aur initial supply.
2. **USDC → KHC rate:** instructor ne confirm nahi kiya → hum ek documented default rakhenge jab tak aap rate na dein.
3. **NFT metadata strategy:** sab NFT ek hi image/metadata share karein, ya har NFT alag? (security-relevant decision).
4. **Secrets (sirf `.env` me):** `SEPOLIA_RPC_URL`, signing key/keystore, `ETHERSCAN_API_KEY`, verified `SEPOLIA_USDC_ADDRESS`.

---

## 16. Agle phase se pehle kya seekhna hai

- ERC20 ka basic concept: `balanceOf`, `transfer`, `approve`, `allowance`, `transferFrom`.
- `decimals` ka matlab: 18 decimals wala 1 token = `1 * 10^18` smallest units (wei-jaise).
- OpenZeppelin v5 me `Ownable(initialOwner)` constructor aur `onlyOwner` modifier.
- `mint` internal function aur usko `onlyOwner` se wrap karna.

---

## ✅ Phase 0 Status: COMPLETE

Environment verified, Foundry project ready, OZ installed, secrets structure safe, architecture documented.
**Next:** Phase 1 — `KhalidToken.sol` (ERC20) + tests. (Aapki approval ke baad shuru karenge.)
