# Phase 4 — USDC → KHC Purchases

> **Contract:** `src/TokenToNFT.sol` (updated) · **Tests:** `test/TokenToNFT.t.sol` + `test/mocks/MockUSDC.sol`
> **Result:** ✅ 34/34 TokenToNFT tests (full suite **64/64**) · **NOT deployed to Sepolia yet** (Phase 5)

---

## 0. Naye terms (beginner-friendly)

- **USDC** = Ek stablecoin (1 USDC ≈ 1 USD). Sepolia par Circle ka test USDC hai. **Sabse ahem: USDC ke 6 decimals hote hain, 18 NAHI.**
- **Decimals** = Token kitne chhote tukdon me toota hai. USDC: 6 → 1 USDC = `1,000,000` raw units. KHC: 18 → 1 KHC = `1,000,000,000,000,000,000` raw units.
- **Rate (exchange rate)** = Kitni KHC per 1 USDC. Hamara default: **1 USDC = 10 KHC**.
- **Inventory** = Contract ke paas mojood KHC jo woh USDC buyers ko bechta hai. Admin supply karta hai.
- **Treasury** = Collected USDC jo contract me jama hota hai; admin withdraw kar sakta hai.

---

## 1. Kya banaya
`TokenToNFT` me ek **naya workflow (A)** add kiya: `buyTokensWithUSDC(usdcAmount)` — user USDC deke KHC khareedta hai. Rate default **1 USDC = 10 KHC** (owner-configurable). Plus KHC inventory deposit + USDC treasury withdraw. **NFT purchase (workflow B) bilkul alag aur unchanged hai.**

## 2. Kyun banaya
Instructor ka verbal workflow: user pehle **USDC se KHC** khareede, phir **5 KHC se NFT**. Ab poora chain mukammal: USDC → KHC → NFT.

## 3. Konsi requirement solve karti hai
- 🟦 Additional (verbal): USDC se custom ERC20 (KHC) khareedna, correct decimals, admin inventory, secure treasury + withdrawals.

## 4. Files banayi / modify ki
| File | Kya |
|------|-----|
| `src/TokenToNFT.sol` | **Modified** — USDC workflow + inventory + rate + USDC treasury add |
| `test/mocks/MockUSDC.sol` | **Naya** — test-only USDC (6 decimals) |
| `test/TokenToNFT.t.sol` | **Modified** — 16 naye USDC tests (constructor ab 4 args) |
| `docs/phase-4-usdc-purchases.md` | **Naya** — ye documentation |

## 5 & 6. Naye functions aur unka kaam

| Function | Kya karta hai |
|----------|---------------|
| `constructor(owner, khcToken, khalidNft, usdcToken)` | Ab **USDC address bhi** leta hai (immutable). Decimals scales compute (10^6, 10^18). Default rate = 10 set. |
| `quoteKHCForUSDC(usdcAmount) → khcOut` | **View** — kitni KHC milegi (pure math, decimals-safe). |
| `buyTokensWithUSDC(usdcAmount) → khcOut` | USDC lo (SafeERC20), inventory se KHC do. `nonReentrant` + CEI. |
| `depositKHCInventory(amount)` | **onlyOwner** — admin KHC inventory supply kare (approve + deposit). |
| `setRate(newKhcPerUsdc)` | **onlyOwner** — rate badlo (> 0). |
| `withdrawUSDC(to, amount)` | **onlyOwner** — collected USDC nikalo. |
| `khcInventory()` / `usdcCollected()` | **Views** — KHC inventory / USDC treasury balance. |

## 7. OZ se kya aaya
`SafeERC20` (USDC + KHC moves), `IERC20`/`IERC20Metadata` (decimals), `Ownable`, `ReentrancyGuard`. Plus `ERC20` (MockUSDC ke liye, test only).

## 8. Custom kya hai
USDC workflow ke saare functions + events (`TokensPurchased`, `InventoryDeposited`, `RateUpdated`, `USDCWithdrawn`) + errors (`ZeroAmount`, `ZeroOutput`, `InsufficientInventory`, `InvalidRate`).

## 9. Override kya kiya aur kyun
`MockUSDC` me `decimals()` **override** karke **6** return kiya (default 18 galat hota) — taake real USDC jaisa behave kare. TokenToNFT me koi override nahi (composition).

---

## 10. Conversion math — DETAIL (sabse ahem)

**Formula:**
```
khcOut (raw, 18-dec) = usdcAmount (raw, 6-dec) × rate × 10^khcDecimals ÷ 10^usdcDecimals
```

**Example 1 (1 USDC, rate 10):**
```
usdcAmount = 1 USDC = 1,000,000 raw
khcOut = 1,000,000 × 10 × 10^18 / 10^6
       = 10 × 10^18
       = 10 KHC ✅
```

**Example 2 (2.5 USDC, rate 10):**
```
usdcAmount = 2,500,000 raw
khcOut = 2,500,000 × 10 × 10^18 / 10^6 = 25 × 10^18 = 25 KHC ✅
```

> **Multiply pehle, divide baad me** — isse chhoti values bhi sahi aati hain (precision loss nahi).
> **Zero-output guard:** `ZeroOutput` error defensive hai. Kyunke KHC (18) > USDC (6) decimals, 1 raw USDC bhi 10^13 raw KHC deta hai — practically kabhi 0 nahi. Phir bhi guard rakha.

## 11. `buyTokensWithUSDC()` — workflow (example)

**Accounts:** Admin, Ali.

**Pre-conditions:**
- Admin ne inventory di: `khc.approve(t2n, 1000e18)` → `t2n.depositKHCInventory(1000e18)`.
- Ali ke paas USDC hai aur usne approve kiya: `usdc.approve(t2n, 1_000_000)`.

**Internal Workflow (CEI + nonReentrant):**
1. **Check:** usdcAmount > 0? khcOut > 0? inventory >= khcOut?
2. **Interaction:** `usdc.safeTransferFrom(ali, t2n, 1_000_000)` — 1 USDC andar.
3. **Interaction:** `khc.safeTransfer(ali, 10e18)` — 10 KHC Ali ko.
4. **Event:** `TokensPurchased(ali, 1_000_000, 10e18, 10)`.

**Expected Result:**
- Ali: −1 USDC, +10 KHC.
- Contract: +1 USDC (treasury), −10 KHC (inventory).

**Security:**
- usdcAmount 0 → revert. Inventory kam → revert (USDC nahi liya).
- Allowance/balance kam → SafeERC20 revert.
- Reentrancy → guard.

## 12. Input parameters — actual example values
- `depositKHCInventory`: `amount = 1000 * 10^18`.
- `buyTokensWithUSDC`: `usdcAmount = 1_000_000` (1 USDC) → returns `10 * 10^18`.
- `setRate`: `newKhcPerUsdc = 20`.
- `withdrawUSDC`: `to = admin`, `amount = 1_000_000`.

## 13. Commands
```bash
forge build
forge test --match-contract TokenToNFTTest -vv
forge test        # poora suite (64 tests)
```

## 14. Test cases aur results (ACTUAL — USDC tests 16/16, suite 64/64)

| Test | Kya check | Result |
|------|-----------|--------|
| `test_USDC_InitialRateAndConfig` | rate=10, usdc set, 6 decimals | ✅ |
| `test_USDC_QuoteHandlesDecimals` | 1→10, 5→50, 2.5→25, smallest non-zero | ✅ |
| `test_USDC_BuySuccess` | USDC in, KHC out, balances sahi | ✅ |
| `test_USDC_FractionalAmount` | 2.5 USDC → 25 KHC | ✅ |
| `test_USDC_ZeroAmountReverts` | 0 USDC → revert | ✅ |
| `test_USDC_InsufficientInventoryReverts_NoUSDCTaken` | inventory kam → revert, USDC safe | ✅ |
| `test_USDC_InsufficientAllowanceReverts` | approve nahi → revert | ✅ |
| `test_USDC_InsufficientBalanceReverts` | USDC balance 0 → revert | ✅ |
| `test_USDC_SetRateChangesQuoteAndPurchase` | rate 20 → quote/purchase double | ✅ |
| `test_USDC_NonOwnerCannotSetRate` | non-owner rate → revert | ✅ |
| `test_USDC_SetRateZeroReverts` | rate 0 → revert | ✅ |
| `test_USDC_NonOwnerCannotDepositInventory` | non-owner deposit → revert | ✅ |
| `test_USDC_WithdrawUSDC_OwnerOnly` | owner USDC withdraw | ✅ |
| `test_USDC_NonOwnerCannotWithdrawUSDC` | non-owner → revert | ✅ |
| `test_USDC_ThenNFT_FullFlow` | USDC→KHC→NFT end-to-end | ✅ |
| `test_ConstructorRejectsZeroUSDC` | usdc=0 → revert | ✅ |

```
TokenToNFT: 34 passed · Full suite: 64 passed; 0 failed
```

## 15. Common errors aur fixes
| Error | Wajah | Fix |
|-------|-------|-----|
| `InsufficientInventory(av, req)` | Contract me KHC inventory kam | Admin `depositKHCInventory` kare |
| `ERC20InsufficientAllowance` (USDC) | USDC approve nahi | `usdc.approve(t2n, amount)` |
| Galat KHC mila (bohat zyada/kam) | Decimals galat samjhe | Hamesha raw units: 1 USDC=1e6, 1 KHC=1e18. Formula use karo |
| `InvalidRate` | setRate(0) | Rate > 0 do |

## 16. Security considerations
- ✅ **USDC decimals (6) sahi handle** — `IERC20Metadata.decimals()` se scale, 18 assume nahi kiya.
- ✅ **Immutable USDC address** — user arbitrary token nahi de sakta; deploy par **verified Sepolia USDC** diya jayega (hardcoded unverified nahi).
- ✅ **Inventory check** sale se pehle (`InsufficientInventory`).
- ✅ **Zero-output / zero-amount guards**.
- ✅ **SafeERC20 + ReentrancyGuard + CEI**.
- ✅ **Rate / deposit / withdraw sab `onlyOwner`**.
- ✅ **USDC aur NFT workflows alag** — alag functions, alag tokens.

## 17. Agle phase se pehle kya seekhna
- **Foundry deploy script** (`forge script`) kaise likhte hain.
- Deploy sequence: KHC → NFT → TokenToNFT(…, **verified USDC**) → `nft.transferOwnership(t2n)` → inventory + metadata.
- `.env` me `SEPOLIA_RPC_URL`, keystore, `ETHERSCAN_API_KEY`, **verified** `SEPOLIA_USDC_ADDRESS`.
- Etherscan verification.

---

## ⚠️ Deployment note (Phase 5 ke liye)
Local tests me humne **MockUSDC** (6 decimals) use ki. Real Sepolia deploy par **MockUSDC use NAHI hogi** — Circle ka **verified** Sepolia USDC address (`.env` ka `SEPOLIA_USDC_ADDRESS`) diya jayega, jise hum Phase 5 me Circle official docs se confirm karenge.

## ✅ Phase 4 Status: COMPLETE — USDC tests 16/16 (suite 64/64)
**Next:** Phase 5 — Foundry deploy scripts + real Sepolia deployment + Etherscan verify.
