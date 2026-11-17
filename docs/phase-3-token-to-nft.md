# Phase 3 — TokenToNFT.sol (5 KHC → 1 NFT)

> **Contract:** `src/TokenToNFT.sol` · **Tests:** `test/TokenToNFT.t.sol`
> **Result:** ✅ 18/18 tests passed (full suite **48/48**) · **NOT deployed to Sepolia yet** (Phase 5)

---

## 0. Naye terms (beginner-friendly)

- **SafeERC20** = OZ ka safe wrapper for ERC20 moves. Agar transfer fail ho ya token "false" return kare, ye revert kar deta hai. (Kuch purane tokens galat behave karte the — SafeERC20 unse bhi bachata.)
- **ReentrancyGuard / `nonReentrant`** = Ek taala. Agar function abhi chal raha ho aur koi usay beech me dobara call kare (re-enter), to revert. Hacking se bachne ke liye.
- **CEI (Checks-Effects-Interactions)** = Secure coding order: pehle **check** karo, phir apni **state update** (effects), aur sabse aakhir me **bahar wale calls** (interactions). Reentrancy se bachata.
- **Atomic transaction** = Ya to poora kaam hota hai ya bilkul nahi. Agar beech me kuch fail → sab wapas (revert).
- **Treasury** = Contract me jama hua paisa (yahan collected KHC).
- **Cursor / index** = Ek pointer jo batata hai agli metadata URI konsi consume honi hai.

---

## 1. Kya banaya
`TokenToNFT` — woh contract jo user se **exactly 5 KHC** leke **1 unique NFT** mint karke user ko deta hai. Ye `KhalidNFT` ka **owner** banta hai. Metadata **admin pehle se register** karta hai (Option B) — buyer koi URI nahi de sakta.

## 2. Kyun banaya
Ye payment + mint ka asli engine hai. Ye ensure karta hai ke NFT **sirf** payment ke badle mile — koi free mint nahi, koi bypass nahi.

## 3. Konsi requirement solve karti hai
- 🟥 Mandatory "Contract 3: TokenToNFT" — owns NFT, 5 KHC transfer, auto-mint 1 NFT, fail par revert, no free mint.
- Option B metadata (admin-approved URIs), SafeERC20, ReentrancyGuard.

## 4. Files banayi / modify ki
| File | Kya |
|------|-----|
| `src/TokenToNFT.sol` | **Naya** — payment + mint contract |
| `test/TokenToNFT.t.sol` | **Naya** — 18 tests (+ ek reentrancy attacker contract) |
| `docs/phase-3-token-to-nft.md` | **Naya** — ye documentation |

## 5 & 6. Functions aur unka kaam

| Function | Kahan se | Kya karta hai |
|----------|----------|---------------|
| `constructor(owner, khcToken, khalidNft)` | **Custom** | KHC + NFT addresses fix (immutable), `nftPrice = 5 × 10^decimals` compute |
| `addMetadataURIs(string[] uris)` | **Custom** `onlyOwner` | Approved IPFS URIs register |
| `buyNFT() → tokenId` | **Custom** `nonReentrant` | 5 KHC lo, agli URI se 1 NFT mint karke buyer ko do |
| `withdrawTokens(to, amount)` | **Custom** `onlyOwner` | Treasury se collected KHC nikalo |
| `availableMetadata() / totalMetadata() / purchasedCount()` | **Custom** views | Inventory status |
| `ownsNFTContract() → bool` | **Custom** view | Ye contract NFT ka owner hai? (ownership verify) |
| `khc() / nft() / nftPrice() / NFT_PRICE_TOKENS()` | **Custom** public | Config read |
| `safeTransferFrom / safeTransfer` | **OZ SafeERC20** | KHC safely move |
| `onlyOwner` / `transferOwnership` | **OZ Ownable** | Admin control |
| `nonReentrant` | **OZ ReentrancyGuard** | Reentrancy block |

## 7. OZ se kya aaya
`IERC20`, `IERC20Metadata`, `SafeERC20`, `ReentrancyGuard`, `Ownable`. Sab audited.

## 8. Custom kya hai
`constructor`, `addMetadataURIs`, `buyNFT`, `withdrawTokens`, aur saari views + events (`MetadataAdded`, `NFTPurchased`, `TokensWithdrawn`) + errors (`ZeroAddress`, `EmptyBatch`, `NoMetadataAvailable`).

## 9. Override kya kiya aur kyun
**Kuch override nahi.** Hum OZ ke building-blocks (SafeERC20 library, ReentrancyGuard modifier, Ownable) **compose** kar rahe hain — inherit/override ki zaroorat nahi, bas use karte hain.

---

## 10. `buyNFT()` — detailed workflow (example)

**Accounts:** Account 1 = Admin, Account 2 = Ali.

**Function:** `buyNFT()`
**Purpose:** User se 5 KHC lekar 1 NFT mint karna.
**Input:** Koi parameter nahi (URI admin-preconfigured; token fixed).
**Caller:** User wallet (Ali).

**Pre-condition (Ali ko pehle):** `khc.approve(address(TokenToNFT), 5e18)`.

**Internal Workflow (CEI + nonReentrant):**
1. **Check:** Koi approved metadata URI bachi hai? Nahi → revert `NoMetadataAvailable`.
2. **Effect:** `uri = _metadataURIs[_nextURIIndex]`; `_nextURIIndex++` (state pehle update).
3. **Interaction (payment):** `khc.safeTransferFrom(ali, address(this), 5e18)` — Ali se 5 KHC contract me. Allowance/balance kam → revert.
4. **Interaction (mint):** `nft.safeMint(ali, uri)` → naya NFT seedha Ali ko. Agar contract NFT ka owner nahi → revert.
5. **Event:** `NFTPurchased(ali, tokenId, 5e18, uri)`.

**Expected Result:**
- Ali ka KHC balance 5 KHC kam.
- TokenToNFT (treasury) ka KHC 5 barha.
- Ali ko exactly 1 NFT (`ownerOf(tokenId) == ali`).
- `purchasedCount` +1, `availableMetadata` −1.

**Security:**
- Galat/kam payment → poora tx fail (NFT nahi milta).
- Unauthorized mint fail (sirf ye contract owner hai).
- Mint fail → payment bhi revert (atomic).
- Reentrancy → `nonReentrant` block.

## 11. Input parameters — actual example values
- `addMetadataURIs`: `["ipfs://bafkreicjwar...z4q", "ipfs://bafkreieotf...woy"]`.
- `buyNFT`: no args; `nftPrice = 5e18` internally.
- `withdrawTokens`: `to = admin`, `amount = 5e18`.

## 12. Expected output
- `nftPrice() == 5000000000000000000` (5 × 10^18).
- `ownsNFTContract() == true` (ownership transfer ke baad).
- Har `buyNFT` → tokenId 1, 2, 3...; buyer ko 1 NFT; treasury +5 KHC.

## 13. Commands
```bash
forge build
forge test --match-contract TokenToNFTTest -vv
forge test        # poora suite (48 tests)
```

## 14. Test cases aur results (ACTUAL — 18/18 PASS)

| Test | Kya check | Result |
|------|-----------|--------|
| `test_Constructor_SetsConfig` | khc/nft/price sahi | ✅ |
| `test_ConstructorRejectsZeroAddress` | zero address → revert | ✅ |
| `test_OwnsNFTContract_AfterTransfer` | ownership transfer verify | ✅ |
| `test_Metadata_Counts` | inventory counts | ✅ |
| `test_NonOwnerCannotAddMetadata` | non-owner add → revert | ✅ |
| `test_AddEmptyBatchReverts` | empty batch → revert | ✅ |
| `test_BuyNFT_Success` | 1 NFT, correct recipient + URI | ✅ |
| `test_BuyNFT_DeductsExactly5KHC` | exactly 5 KHC deduct + treasury | ✅ |
| `test_BuyNFT_RepeatPurchasesUniqueIdsAndOrderedURIs` | IDs 1,2; URIs FIFO | ✅ |
| `test_BuyNFT_ZeroAllowanceReverts` | allowance 0 → revert | ✅ |
| `test_BuyNFT_InsufficientBalanceReverts` | balance kam → revert, no NFT | ✅ |
| `test_BuyNFT_ExhaustedInventoryReverts_AndNoPaymentTaken` | inventory khatam → revert + payment wapis | ✅ |
| `test_BuyNFT_RevertsIfContractNotNFTOwner_AndPaymentRolledBack` | ownership nahi → revert + payment wapis | ✅ |
| `test_NoAdminBypass_AdminMustAlsoPay` | admin bhi free mint nahi kar sakta | ✅ |
| `test_Reentrancy_Blocked` | reentrancy attack → revert | ✅ |
| `test_WithdrawTokens_OwnerOnly` | owner withdraw works | ✅ |
| `test_NonOwnerCannotWithdraw` | non-owner withdraw → revert | ✅ |
| `testFuzz_MultipleBuyers` | kai buyers, sequential IDs | ✅ |

```
18 passed; 0 failed; 0 skipped   (full suite: 48 passed)
```

## 15. Common errors aur fixes
| Error | Wajah | Fix |
|-------|-------|-----|
| `ERC20InsufficientAllowance` | buyNFT se pehle approve nahi kiya | Pehle `khc.approve(tokenToNFT, 5e18)` |
| `ERC20InsufficientBalance` | buyer ke paas 5 KHC nahi | Pehle KHC khareedo (Phase 4) ya admin se lo |
| `OwnableUnauthorizedAccount` (buyNFT ke andar) | NFT ki ownership TokenToNFT ko transfer nahi hui | `nft.transferOwnership(tokenToNFT)` (Phase 5 deploy step) |
| `NoMetadataAvailable` | approved URIs khatam | Admin aur `addMetadataURIs([...])` register kare |
| `ReentrancyGuardReentrantCall` | malicious re-entry | Expected — guard kaam kar raha |

## 16. Security considerations (poori list)
- ✅ **Only our ERC20:** token address immutable; buyNFT me koi token param nahi → arbitrary token se bypass namumkin.
- ✅ **msg.sender se payment:** `safeTransferFrom(msg.sender, ...)` — kisi aur ke tokens nahi khinch sakte.
- ✅ **Exactly 5 KHC:** `nftPrice` decimals se compute (galat units nahi).
- ✅ **SafeERC20:** transfer fail → revert.
- ✅ **CEI + ReentrancyGuard:** reentrancy double-protected.
- ✅ **Atomic:** mint fail → payment revert.
- ✅ **No free mint / no admin bypass:** NFT paane ka ek hi raasta = pay. Admin ko bhi pay karna (test se proven).
- ✅ **Buyer URI control nahi:** approved URIs hi mint hoti hain (Option B).
- ✅ **Withdraw onlyOwner:** treasury sirf admin nikaal sakta.

## 17. Agle phase se pehle kya seekhna
- **USDC** ke 6 decimals vs KHC ke 18 decimals — conversion math.
- Rate formula: kitna KHC per USDC, rounding se zero-output se bachna.
- Inventory: admin KHC `transfer` karke TokenToNFT me supply dalega (Phase 4).
- Same contract me USDC treasury + withdraw.

---

## ✅ Phase 3 Status: COMPLETE — 18/18 (suite 48/48)
**Next:** Phase 4 — USDC se KHC khareedne ka flow (`buyTokensWithUSDC`) TokenToNFT me add.
