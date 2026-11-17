# 📁 Project Files — Summary / Abstract Guide

> **Maqsad:** Is file ko parh kar sirf ek nazar me samajh aa jaye ke project ki **har file kya karti hai** aur **ab tak kya hua hai** — bina code khole.
> **Status:** Phase 0 ✅ · Phase 1 ✅ · Phase 2 ✅ · Phase 3 ✅ (local tests **48/48 pass**) · **Sepolia deploy abhi NAHI hua** (Phase 5 me hoga).

---

## 🧱 Smart Contracts (`src/`)

### `src/KhalidToken.sol`  🟢 *built + locally tested*
**Abstract:** Hamari project ki currency — ek ERC20 token jiska naam **"Khalid Token"**, symbol **KHC**, 18 decimals. Deploy par admin ko **1,000,000 KHC** mil jate hain. Sirf admin (`onlyOwner`) aur tokens `mint()` kar sakta hai — koi aam user nahi. Baaki saara standard behaviour (`transfer`, `approve`, `transferFrom`, `allowance`, `balanceOf`) OpenZeppelin se inherited hai. **Yahi KHC aage NFT khareedne (5 KHC = 1 NFT) aur USDC se buy karne me use hoga.**
*Custom code:* `constructor` + `mint()`. *OZ se:* `ERC20`, `Ownable`.

### `src/KhalidNFT.sol`  🟢 *built + locally tested*
**Abstract:** ERC721 NFT collection (naam **"Khalid NFT"**, symbol **KNFT**). Har NFT ka **unique tokenId** (1, 2, 3… auto-increment, duplicate kabhi nahi) aur apni **per-token IPFS metadata URI** (`ERC721URIStorage`). Mint sirf `onlyOwner` (`safeMint(to, uri)` → tokenId return). URI owner deta hai (user nahi) → approved artwork safe. Ownership Phase 3 me `TokenToNFT` ko transfer hogi. Emits `NFTMinted`.
*Custom:* `constructor`, `safeMint()`, `totalMinted()`. *OZ se:* `ERC721`, `ERC721URIStorage`, `Ownable`.

### `src/TokenToNFT.sol`  🟢 *built + locally tested*
**Abstract:** Payment + mint engine. `KhalidNFT` ka **owner** banta hai (ownership transfer ke baad). `buyNFT()` user se **exactly 5 KHC** le (`SafeERC20`), aur **admin-approved** next IPFS URI se **1 NFT** mint karke buyer ko de — buyer URI nahi de sakta (Option B). `ReentrancyGuard` + CEI; payment/mint fail → poora tx revert; no free-mint/admin-bypass. `addMetadataURIs` + `withdrawTokens` (onlyOwner). `nftPrice` = 5 × 10^decimals (galat units se safe). USDC→KHC sale Phase 4 me isi me add hoga.
*Custom:* `constructor`, `addMetadataURIs`, `buyNFT`, `withdrawTokens`, views. *OZ se:* `SafeERC20`, `ReentrancyGuard`, `Ownable`, `IERC20(Metadata)`.

---

## 🧪 Tests (`test/`)

### `test/KhalidToken.t.sol`  🟢 *14/14 pass*
**Abstract:** KhalidToken ke liye Foundry tests — ek **local in-memory EVM** par chalte hain (MetaMask/Sepolia ki zaroorat nahi). Check karte hain: initial supply, owner, admin-only mint, **non-owner mint reject**, transfer, approve/allowance, transferFrom, insufficient balance/allowance reverts, ownership transfer, aur ek 256-run **fuzz test**. Command: `forge test`.

### `test/KhalidNFT.t.sol`  🟢 *16/16 pass*
**Abstract:** KhalidNFT ke Foundry tests (local EVM). Check: name/symbol, owner, incrementing unique IDs, per-token URI, balanceOf/ownerOf, `NFTMinted` event, **non-owner mint reject**, zero-address/nonexistent-token reverts, NFT transfer + approval flow, **ownership transfer to (simulated) TokenToNFT with no admin bypass**, aur 256-run fuzz for sequential IDs.

### `test/TokenToNFT.t.sol`  🟢 *18/18 pass*
**Abstract:** TokenToNFT ke tests (+ ek malicious `ReentrantBuyer` contract). Check: config/price, zero-address constructor reject, ownership verify, metadata add (owner-only, empty reject), successful buy (correct recipient + URI), **exactly 5 KHC deduct + treasury**, repeat unique IDs + FIFO URIs, zero/insufficient allowance & balance reverts, **inventory exhaustion with no payment taken**, **mint-fail (not owner) rolls back payment**, **no admin free-mint bypass**, **reentrancy blocked**, owner-only withdraw, aur fuzz multiple buyers.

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

### `docs/project-files.md`  ← *(ye file)*
**Abstract:** Har file ka ek-nazar summary/abstract (jo aap abhi parh rahe ho).

---

## 📦 Other

### `deployments/.gitkeep`
**Abstract:** `deployments/` folder (abhi khali) ko git me zinda rakhne ke liye placeholder. Phase 5 me yahan deployed contract addresses ka JSON aayega.

### `README.md`
**Abstract:** Project ka main front page — overview, 3 contracts, tech stack, quick-start commands, aur **progress tracker** (konsa phase complete).

### `lib/` (openzeppelin-contracts, forge-std)
**Abstract:** Bahar se aayi (installed) libraries. **Hamara code nahi** — ye audited OpenZeppelin contracts aur Foundry test helpers hain jin par hum build karte hain. Git submodules hain.

---

## 🚦 Deployment reality check

| Cheez | Status |
|-------|--------|
| Local compile (`forge build`) | ✅ Successful |
| Local tests (`forge test`) | ✅ 48/48 pass (KHC 14 + NFT 16 + TokenToNFT 18) |
| Sepolia deploy (`--broadcast`) | 🔴 **NOT DONE** (no address, no tx hash) |
| Etherscan verify | 🔴 Not done |

> Jab tak `broadcast/` folder na bane aur Sepolia par tx hash + address na ho, contract **DEPLOYED nahi** samjha jayega. Real deploy Phase 5 me (ya aapki marzi se practice deploy ab).
