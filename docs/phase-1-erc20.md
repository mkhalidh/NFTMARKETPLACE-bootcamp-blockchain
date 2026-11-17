# Phase 1 — KhalidToken.sol (ERC20)

> **Contract:** `src/KhalidToken.sol` · **Tests:** `test/KhalidToken.t.sol`
> **Result:** ✅ 14/14 tests passed (solc 0.8.28, OZ v5.7)

---

## 0. Naye terms (beginner-friendly)

- **Mint** = Naye tokens "paida" karna (supply barhti hai). Sirf admin kar sakta hai.
- **Burn** = Tokens khatam karna (supply ghat'ti hai). Hum abhi use nahi kar rahe.
- **Decimals** = Token kitne chhote tukdon me divide ho sakta hai. 18 decimals ka matlab: **1 KHC = 1,000,000,000,000,000,000 (1e18) smallest units**. Jaise 1 rupya = 100 paise, waise 1 KHC = 1e18 "wei-jaise" units.
- **allowance** = Kisi doosre address ko aapki taraf se kitne tokens kharch karne ki ijazat hai.
- **onlyOwner** = Ek "modifier" (function ke upar ek guard) jo function ko sirf owner ke liye allowed banata hai; baaki sab reject.
- **Custom error** = OZ v5 me revert messages ab strings ke bajaye `OwnableUnauthorizedAccount(address)` jaise typed errors hote hain (cheaper gas + precise).

---

## 1. Kya banaya
`KhalidToken` naam ka ERC20 token (symbol **KHC**). Deploy par admin ko **1,000,000 KHC** mil jate hain. Admin (owner) aur mint kar sakta hai; aam user nahi.

## 2. Kyun banaya
Ye project ki **currency** hai. Aage user isi KHC ko kharch karke (5 KHC) NFT khareedega. USDC se bhi user pehle KHC hi khareedega (Phase 4).

## 3. Konsi requirement solve karti hai
- 🟥 Mandatory: "Contract 1: ERC20 Token" — custom ERC20, name/symbol/supply, OZ, admin-only mint, standard transfer/approve, users mint nahi kar sakte.

## 4. Files banayi / modify ki
| File | Kya |
|------|-----|
| `src/KhalidToken.sol` | **Naya** — ERC20 contract |
| `test/KhalidToken.t.sol` | **Naya** — 14 Foundry tests |
| `docs/phase-1-erc20.md` | **Naya** — ye documentation |

## 5 & 6. Functions aur unka kaam

| Function | Kahan se | Kya karta hai |
|----------|----------|---------------|
| `constructor(address initialOwner)` | **Custom** | Name/symbol set karta hai, owner set karta hai, 1,000,000 KHC admin ko mint karta hai |
| `mint(address to, uint256 amount)` | **Custom** (wraps OZ `_mint`) | **onlyOwner** — naye KHC banata hai |
| `transfer(to, amount)` | **OZ ERC20** | Apne tokens kisi ko bhejna |
| `approve(spender, amount)` | **OZ ERC20** | Kisi ko apne tokens kharchne ki ijazat dena |
| `allowance(owner, spender)` | **OZ ERC20** | Ijazat kitni bachi hai, check |
| `transferFrom(from, to, amount)` | **OZ ERC20** | Approved spender doosre ke tokens move kare (allowance ghat'ti hai) |
| `balanceOf(account)` | **OZ ERC20** | Kisi ka balance |
| `totalSupply()` | **OZ ERC20** | Total tokens in existence |
| `owner()` / `transferOwnership()` | **OZ Ownable** | Owner kaun hai / ownership transfer |

## 7. OZ se kya aaya
`ERC20` (poori token logic + `Transfer`/`Approval` events) aur `Ownable` (`owner()`, `onlyOwner`, `transferOwnership`). Ye audited code hai — hum dobara nahi likhte.

## 8. Custom kya hai
Sirf `constructor` aur `mint()`. Baaki sab inherited (OZ se) hai.

## 9. Override kya kiya aur kyun
**Kuch bhi override nahi kiya.** Humne jaan-boojh kar `decimals()` override nahi kiya taake default **18** rahe (requirement). `mint` ko override nahi, balke ek naya public wrapper banaya jo OZ ke `internal _mint` ko `onlyOwner` ke peeche call karta hai — isse users mint nahi kar sakte.

## 10. Internal workflow — realistic example

**Accounts:** Account 1 = Admin (Khalid), Account 2 = Ali, Account 3 = Ahmed.

1. **Deploy:** `new KhalidToken(admin)` → admin ke paas 1,000,000 KHC, `owner() == admin`.
2. **Admin → Ali transfer:** admin `transfer(ali, 100e18)` → Ali ke paas 100 KHC.
3. **Approve + transferFrom:** admin `approve(ali, 50e18)`; phir Ali `transferFrom(admin, ahmed, 30e18)` → Ahmed ko 30 KHC, allowance 20 bachi.
4. **Admin mint:** admin `mint(ali, 500e18)` → Ali +500 KHC, totalSupply barhti hai.
5. **Non-owner mint (Ali):** `mint(...)` → **REVERT** `OwnableUnauthorizedAccount(ali)`. ✅ Security kaam kar rahi.

## 11. Input parameters — actual example values
- `constructor`: `initialOwner = admin` → mints `INITIAL_SUPPLY = 1_000_000 * 10**18 = 1000000000000000000000000` units.
- `mint`: `to = ali`, `amount = 500 * 1e18` → Ali ko 500 KHC.
- `transferFrom`: `from = admin`, `to = ahmed`, `amount = 30e18`.

## 12. Expected output
- `totalSupply() = 1,000,000 KHC` (deploy ke baad).
- `balanceOf(admin) = 1,000,000 KHC`.
- `owner() = admin`.
- Non-owner mint → revert.

## 13. Commands
```bash
forge build        # compile
forge test -vv     # run tests (verbose)
```

## 14. Test cases aur results (ACTUAL — 14/14 PASS)

| Test | Kya check karta hai | Result |
|------|---------------------|--------|
| `test_NameSymbolDecimals` | name=Khalid Token, symbol=KHC, decimals=18 | ✅ PASS |
| `test_InitialSupplyMintedToAdmin` | 1,000,000 KHC admin ko | ✅ PASS |
| `test_OwnerIsAdmin` | owner() == admin | ✅ PASS |
| `test_OwnerCanMint` | admin mint kar sakta hai | ✅ PASS |
| `test_NonOwnerCannotMint` | Ali mint → revert | ✅ PASS |
| `test_MintToZeroAddressReverts` | mint to 0x0 → revert | ✅ PASS |
| `test_Transfer` | transfer works | ✅ PASS |
| `test_TransferInsufficientBalanceReverts` | balance kam → revert | ✅ PASS |
| `test_Approve` | allowance set hoti hai | ✅ PASS |
| `test_TransferFromWithAllowance` | approved spending + allowance ghat'ti hai | ✅ PASS |
| `test_TransferFromInsufficientAllowanceReverts` | allowance kam → revert | ✅ PASS |
| `test_UserCannotSpendOthersTokensWithoutAllowance` | bina allowance doosre ke tokens nahi | ✅ PASS |
| `test_OwnershipCanBeTransferred` | ownership transfer + purana owner mint nahi kar sakta | ✅ PASS |
| `testFuzz_OwnerMint` | 256 random inputs — supply math sahi | ✅ PASS |

```
14 passed; 0 failed; 0 skipped
```

## 15. Common errors aur fixes
| Error | Fix |
|-------|-----|
| `Ownable` constructor arg missing | OZ v5 me `Ownable(initialOwner)` zaroori |
| `vm.expectRevert` galat selector | OZ v5 custom errors use karo: `Ownable.OwnableUnauthorizedAccount.selector`, `IERC20Errors.ERC20InsufficientBalance.selector` |
| mint karte waqt chhoti value di | Yaad rakho 18 decimals — `5 KHC = 5e18`, na ke `5` |

## 16. Security considerations
- ✅ `mint()` sirf `onlyOwner` — koi user naye tokens nahi bana sakta.
- ✅ `approve`/`transferFrom` standard — ek user doosre ke tokens **sirf** allowance ke andar move kar sakta hai, warna revert.
- ✅ `_mint` zero-address ko mint reject karta hai.
- ✅ Ownership transfer ke baad purana owner mint nahi kar sakta (Phase 3/5 ke liye important pattern).

## 17. Agle phase se pehle kya seekhna
- ERC721 (NFT) kaise ERC20 se different hai: har token **unique** (`tokenId`), balance ke bajaye **ownerOf(tokenId)**.
- `tokenURI` kya hai aur IPFS metadata se kaise judta hai.
- `ERC721URIStorage` extension (per-token metadata URI).

---

## ✅ Phase 1 Status: COMPLETE — 14/14 tests passing
**Next:** Phase 2 — `KhalidNFT.sol` (ERC721 + Ownable + IPFS metadata).
