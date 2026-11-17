# 📁 Project Files — Summary / Abstract Guide

> **Maqsad:** Is file ko parh kar sirf ek nazar me samajh aa jaye ke project ki **har file kya karti hai** aur **ab tak kya hua hai** — bina code khole.
> **Status:** Phase 0–4 ✅ · Factory ✅ · Frontend (Phase 6) ✅ · IPFS docs (Phase 7) ✅ · E2E procedure (Phase 8) ✅ · tests **90/90** · **Sepolia deploy + Vercel abhi NAHI hua** (aap `--broadcast` karenge).

### `frontend/` — 🟢 *built (The Foundry DApp)*
**Abstract:** React + Vite + Tailwind + ethers v6 + GSAP + lucide. Minimal "Foundry" design (Inter + JetBrains Mono, graphite + molten accent, ownership-schematic signature). Pages: Landing, Explore (reads factory registry), Create (createProject form + live schematic), Project detail (buy token / mint NFT / my NFTs / admin controls), 404. Wallet context (MetaMask + Sepolia switch), toast tx-feedback, skeleton/empty/error/not-configured states. No secrets in browser; payment authority on-chain. Deploy: Vercel (root `frontend`). Detail: [[phase-6-frontend]] doc.

---

## 🧱 Smart Contracts (`src/`)

### `src/NFTFactory.sol`  🟢 *built + locally tested*
**Abstract:** **Factory contract** — ek `createProject(params)` call me poora project deploy karti hai: ERC20 + ERC721 NFT + TokenToNFT, inhe connect karti hai, NFT ownership TokenToNFT ko deti hai, aur on-chain **registry** rakhti hai. Har project independent (apna token/NFT/price/rate/admin). Key: `creator = msg.sender` (external wallet) har contract ko explicit `initialOwner` banta — factory khud kuch own nahi karti. Inventory auto-deposit NAHI karti (creator baad me karta).
*Custom:* `createProject`, `projectCount`, `getProject`, `getProjectsByCreator`.

### `src/KhalidToken.sol`  🟢 *built + locally tested*
**Abstract:** Project ki currency — ek ERC20 token jiska **name/symbol/initialSupply ab configurable** (constructor se). Original Khalid default: "Khalid Token"/"KHC"/1,000,000. Sirf admin (`onlyOwner`) `mint()` kar sakta. Baaki standard behaviour OZ se. Yahi token NFT khareedne + USDC se buy karne me use hota hai.
*Custom:* `constructor(owner, name, symbol, supply)` + `mint()`. *OZ se:* `ERC20`, `Ownable`.

### `src/KhalidNFT.sol`  🟢 *built + locally tested*
**Abstract:** ERC721 NFT collection (**name/symbol ab configurable** constructor se). Har NFT ka **unique tokenId** (1, 2, 3… auto-increment, duplicate kabhi nahi) aur apni **per-token IPFS metadata URI** (`ERC721URIStorage`). Mint sirf `onlyOwner` (`safeMint(to, uri)` → tokenId return). URI owner deta hai (user nahi) → approved artwork safe. Ownership Phase 3 me `TokenToNFT` ko transfer hogi. Emits `NFTMinted`.
*Custom:* `constructor`, `safeMint()`, `totalMinted()`. *OZ se:* `ERC721`, `ERC721URIStorage`, `Ownable`.

### `src/TokenToNFT.sol`  🟢 *built + locally tested (Phase 3 + 4)*
**Abstract:** Payment + mint engine; `KhalidNFT` ka **owner**. **Do alag workflows:**
- **(A) USDC → KHC:** `buyTokensWithUSDC(usdcAmount)` — user USDC deke KHC khareede. Rate default **1 USDC = 10 KHC**, `setRate` se owner-configurable. USDC (6) vs KHC (18) decimals `IERC20Metadata.decimals()` se handle. Admin `depositKHCInventory` se KHC supply; USDC treasury `withdrawUSDC` (onlyOwner).
- **(B) price → 1 NFT:** `buyNFT()` — **configurable price** (default 5 KHC) le (`SafeERC20`) aur admin-approved next IPFS URI se 1 NFT mint kare (buyer URI nahi de sakta). `withdrawTokens` (onlyOwner).

Dono `ReentrancyGuard` + CEI; fail → full revert; no free-mint/admin-bypass; USDC address immutable (deploy par verified Sepolia USDC).
*Custom:* `constructor`, `buyTokensWithUSDC`, `quoteKHCForUSDC`, `depositKHCInventory`, `setRate`, `withdrawUSDC`, `addMetadataURIs`, `buyNFT`, `withdrawTokens`, views. *OZ se:* `SafeERC20`, `ReentrancyGuard`, `Ownable`, `IERC20(Metadata)`.

### `src/../test/mocks/MockUSDC.sol`  🟢 *test-only*
**Abstract:** Real USDC jaisa mock (6 decimals, `decimals()` override). Sirf local Foundry tests me; real deploy par Circle ka verified Sepolia USDC use hoga.

---

## 🧪 Tests (`test/`)

### `test/KhalidToken.t.sol`  🟢 *14/14 pass*
**Abstract:** KhalidToken ke liye Foundry tests — ek **local in-memory EVM** par chalte hain (MetaMask/Sepolia ki zaroorat nahi). Check karte hain: initial supply, owner, admin-only mint, **non-owner mint reject**, transfer, approve/allowance, transferFrom, insufficient balance/allowance reverts, ownership transfer, aur ek 256-run **fuzz test**. Command: `forge test`.

### `test/KhalidNFT.t.sol`  🟢 *16/16 pass*
**Abstract:** KhalidNFT ke Foundry tests (local EVM). Check: name/symbol, owner, incrementing unique IDs, per-token URI, balanceOf/ownerOf, `NFTMinted` event, **non-owner mint reject**, zero-address/nonexistent-token reverts, NFT transfer + approval flow, **ownership transfer to (simulated) TokenToNFT with no admin bypass**, aur 256-run fuzz for sequential IDs.

### `test/NFTFactory.t.sol`  🟢 *24/24 pass*
**Abstract:** NFTFactory ke tests — all-three-deploy, project-specific name/symbol, supply, configurable price/rate, ERC20/TokenToNFT owner = creator, NFT owner = TokenToNFT, factory retains no ownership, two independent projects, cross-project isolation, user can't mint another project's token, direct NFT mint blocked, successful payment = 1 NFT, allowance revert, invalid params (zero usdc/supply/price/rate/empty symbol), registry correctness, ProjectCreated event, USDC purchase with project token.

### `test/TokenToNFT.t.sol`  🟢 *36/36 pass*
**Abstract:** TokenToNFT ke tests (+ malicious `ReentrantBuyer`). **NFT (18):** config, ownership verify, metadata add, successful buy, exactly-5-KHC deduct, unique IDs + FIFO URIs, allowance/balance reverts, inventory exhaustion (no payment), mint-fail rollback, no admin bypass, reentrancy blocked, owner-only withdraw, fuzz. **USDC (16):** rate/config, decimals quote (1→10, 2.5→25), successful buy, fractional, zero-amount, insufficient inventory/allowance/balance, setRate (owner-only, zero reject), deposit (owner-only), USDC withdraw (owner-only), **USDC→KHC→NFT full flow**, zero-USDC constructor.

---

## ⚙️ Foundry Config

### `foundry.toml`
**Abstract:** Foundry ka main config. Compiler **solc 0.8.28** pin, import **remappings** (`@openzeppelin/...` → `lib/`), aur named RPC + Etherscan jo **env variables** se values uthate hain (koi secret file me nahi). Pin isliye ke local build aur Etherscan verification byte-for-byte match karein.

### `remappings.txt`
**Abstract:** Import shortcuts ki alag copy (editors/tools ke liye) — `@openzeppelin/contracts/` ko `lib/openzeppelin-contracts/contracts/` par map karta hai.

### `foundry.lock`
**Abstract:** Installed libraries (OZ, forge-std) ki exact versions **lock** karta hai taake sab ke paas same code ho. Isay haath nahi lagate.

### `.gitmodules`
**Abstract:** `lib/` ki libraries git **submodules** ke taur par register — batata hai konsi library kis GitHub repo + version se aayi (OZ v5.7.0, forge-std v1.17.0).

---

## 🔐 Secrets & Git

### `.env.example`  (template — commit hoti hai)
**Abstract:** Secrets ka **khali template**. Isay copy karke `.env` banate ho aur real values dalte ho. Variables: `SEPOLIA_RPC_URL`, `PRIVATE_KEY` (ya keystore better), `ETHERSCAN_API_KEY`, `SEPOLIA_USDC_ADDRESS`, `PINATA_JWT`. **Real `.env` kabhi commit nahi hoti.**

### `.gitignore`
**Abstract:** Git ko batata hai konsi files ignore karni hain — `.env` (secrets), `out/`, `cache/`, `node_modules/`. **Khaas baat:** `docs/` ko jaan-boojh kar ignore NAHI kiya (kyunke phase docs graded deliverables hain).

---

## 📚 Documentation (`docs/`)

### `docs/phase-0-setup.md`  🟢
**Abstract:** Phase 0 ka poora record (Roman Urdu) — environment versions, Foundry setup, **architecture Mermaid diagram**, `forge build` vs `test` vs fork-test vs `script` vs `--broadcast` vs `cast` ka farq, RPC-reuse, mandatory-vs-additional requirements, aur keystore security.

### `docs/phase-1-erc20.md`  🟢
**Abstract:** Phase 1 ka poora record (Roman Urdu) — KhalidToken ka har function (OZ vs custom), Ali/Ahmed misaalein, 14 test cases unke results ke sath, common errors + fixes, security points.

### `docs/phase-2-erc721.md`  🟢
**Abstract:** Phase 2 ka poora record (Roman Urdu) — KhalidNFT ka har function, ERC721 vs ERC20 farq, tokenURI/IPFS metadata samjhaya, 16 test cases results ke sath, MetaMask image troubleshooting hint, security points.

### `docs/phase-3-token-to-nft.md`  🟢
**Abstract:** Phase 3 ka poora record (Roman Urdu) — TokenToNFT ka har function, SafeERC20/ReentrancyGuard/CEI samjhaya, `buyNFT()` ka step-by-step workflow (Ali example), 18 test cases results ke sath, poori security checklist.

### `docs/phase-4-usdc-purchases.md`  🟢
**Abstract:** Phase 4 ka poora record (Roman Urdu) — USDC→KHC workflow, **6 vs 18 decimals conversion math** (worked examples), rate/inventory/treasury functions, `buyTokensWithUSDC()` ka step-by-step, 16 USDC test cases, security + deployment note (MockUSDC vs verified Sepolia USDC).

### `docs/phase-5-factory.md`  🟢
**Abstract:** NFTFactory ka poora record (Roman Urdu) — factory contract kya/kyun, `new` se deployment, **`msg.sender` ka masla** aur dynamic ownership, Factory→ERC20→NFT→TokenToNFT workflow (sequence diagram), Ali/Ahmed do-project example, 24 test cases, gas + security.

### `docs/phase-5-deployment.md`  🟢
**Abstract:** Phase 5 ka poora record (Roman Urdu) — RPC/keystore/env/funding ka step-by-step VS Code setup, verified Circle USDC address, deploy script explanation, har command ka matlab/input/output, review checklist, deploy-ke-baad `cast` manual testing steps. (Deploy abhi pending — aap karenge.)

### `docs/project-files.md`  ← *(ye file)*
**Abstract:** Har file ka ek-nazar summary/abstract (jo aap abhi parh rahe ho).

---

## 📦 Other

### `script/DeployLocal.s.sol`  🟢 *local Anvil deploy*
**Abstract:** Local-dev deploy (chain 31337): MockUSDC + NFTFactory + Khalid project (createProject, creator = Anvil account[0]), inventory + metadata setup, aur account[1..3] ko 10,000 MockUSDC mint. `deployments/local.json` likhta hai. Contracts/tests unchanged. Detail: [[phase-6-local-anvil]].

### `script/Deploy.s.sol`  🟡 *ready (not broadcast)*
**Abstract:** Foundry deploy script (factory-based). Ek sequence me: **NFTFactory deploy** → `createProject(Khalid params, verified USDC)` → creator (= deployer) **10,000 KHC inventory deposit** → **2 approved IPFS URIs register** → addresses console + `deployments/sepolia.json` (NFTFactory + creator + 3 contracts) me likhta hai. Dry-run se review, phir `--broadcast --verify`. Compiles clean; abhi tak broadcast nahi hua.

### `deployments/sepolia.example.json`
**Abstract:** Deployed-addresses JSON ka shape/template (admin, USDC, KHC, NFT, TokenToNFT). Real `deployments/sepolia.json` script `--broadcast` par khud likhta hai.

### `deployments/.gitkeep`
**Abstract:** `deployments/` folder ko git me zinda rakhne ke liye placeholder.

### `README.md`
**Abstract:** Project ka main front page — overview, 3 contracts, tech stack, quick-start commands, aur **progress tracker** (konsa phase complete).

### `lib/` (openzeppelin-contracts, forge-std)
**Abstract:** Bahar se aayi (installed) libraries. **Hamara code nahi** — ye audited OpenZeppelin contracts aur Foundry test helpers hain jin par hum build karte hain. Git submodules hain.

---

## 🚦 Deployment reality check

| Cheez | Status |
|-------|--------|
| Local compile (`forge build`) | ✅ Successful |
| Local tests (`forge test`) | ✅ 90/90 pass (Factory 24 + KHC 14 + NFT 16 + TokenToNFT 36) |
| Sepolia deploy (`--broadcast`) | 🔴 **NOT DONE** (no address, no tx hash) |
| Etherscan verify | 🔴 Not done |

> Jab tak `broadcast/` folder na bane aur Sepolia par tx hash + address na ho, contract **DEPLOYED nahi** samjha jayega. Real deploy Phase 5 me (ya aapki marzi se practice deploy ab).
