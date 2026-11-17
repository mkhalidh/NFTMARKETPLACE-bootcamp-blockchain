# Phase 2 — KhalidNFT.sol (ERC721 NFT)

> **Contract:** `src/KhalidNFT.sol` · **Tests:** `test/KhalidNFT.t.sol`
> **Result:** ✅ 16/16 tests passed (solc 0.8.28, OZ v5.7) · **NOT deployed to Sepolia yet** (Phase 5)

---

## 0. Naye terms (beginner-friendly)

- **ERC721** = NFT standard. ERC20 se farq: ERC20 me sab tokens barabar (fungible), ERC721 me **har token unique** (non-fungible). Balance ke bajaye **`ownerOf(tokenId)`**.
- **tokenId** = Har NFT ka unique number (hamare paas 1, 2, 3...). Duplicate kabhi nahi.
- **tokenURI** = Ek link (hamare case me IPFS) jo us NFT ki **metadata JSON** par point karta hai. Metadata JSON ke andar `name`, `description`, aur **`image`** (asli tasveer ka link) hota hai.
- **ERC721URIStorage** = OZ extension jo **har token ki apni alag URI** store karne deta hai (`_setTokenURI`).
- **IPFS** = Decentralized file storage. `ipfs://<CID>` ek permanent content address hai.
- **`_safeMint`** = `_mint` ka safe version — agar NFT kisi **contract** ko ja raha ho to check karta hai ke woh NFT receive kar sakta hai (warna NFT phans na jaye).

---

## 1. Kya banaya
`KhalidNFT` — ek ERC721 NFT collection (naam **"Khalid NFT"**, symbol **KNFT**). Har NFT ka unique `tokenId` (1 se shuru) aur apni IPFS metadata URI. Mint **sirf owner** kar sakta hai.

## 2. Kyun banaya
Ye woh NFT hai jo user **5 KHC** kharch karke payega (Phase 3). Abhi owner admin hai; Phase 3 me ownership **TokenToNFT** ko di jayegi taake sirf valid payment par mint ho.

## 3. Konsi requirement solve karti hai
- 🟥 Mandatory "Contract 2: ERC721 NFT" — ERC721, Ownable, unique token IDs, IPFS metadata, only-owner mint, transfers/approvals.

## 4. Files banayi / modify ki
| File | Kya |
|------|-----|
| `src/KhalidNFT.sol` | **Naya** — ERC721 contract |
| `test/KhalidNFT.t.sol` | **Naya** — 16 Foundry tests |
| `docs/phase-2-erc721.md` | **Naya** — ye documentation |

## 5 & 6. Functions aur unka kaam

| Function | Kahan se | Kya karta hai |
|----------|----------|---------------|
| `constructor(address initialOwner)` | **Custom** | Name/symbol set, owner set (initially admin) |
| `safeMint(address to, string uri) → uint256` | **Custom** | **onlyOwner** — naya unique NFT mint, URI assign, tokenId return |
| `totalMinted() → uint256` | **Custom** | Ab tak kitne NFT bane |
| `tokenURI(tokenId)` | **OZ ERC721URIStorage** | Us NFT ki metadata URI parho |
| `ownerOf(tokenId)` | **OZ ERC721** | Ek NFT ka maalik kaun |
| `balanceOf(owner)` | **OZ ERC721** | Kisi ke paas kitne NFT |
| `transferFrom / safeTransferFrom` | **OZ ERC721** | NFT doosre ko bhejna |
| `approve / getApproved / setApprovalForAll` | **OZ ERC721** | Kisi ko apna NFT move karne ki ijazat |
| `owner() / transferOwnership()` | **OZ Ownable** | Owner kaun / ownership transfer (Phase 3 key step) |

## 7. OZ se kya aaya
`ERC721` (core NFT logic + Transfer/Approval events), `ERC721URIStorage` (per-token URI), `Ownable` (`onlyOwner`, `transferOwnership`). Sab audited.

## 8. Custom kya hai
`constructor`, `safeMint()`, `totalMinted()`, aur `NFTMinted` event. Baaki sab inherited.

## 9. Override kya kiya aur kyun
**Kuch explicitly override nahi kiya.** `ERC721URIStorage` khud `tokenURI()` aur `supportsInterface()` ko handle kar leta hai, aur hum sirf isi ek extension ko inherit kar rahe hain — isliye manual override ki zaroorat nahi padi. (Agar aur extensions milatein to override karna padta.)

## 10. Internal workflow — realistic example

**Accounts:** Account 1 = Admin, Account 2 = Ali, Account 3 = Ahmed.

1. **Deploy:** `new KhalidNFT(admin)` → `owner() == admin`, `totalMinted() == 0`.
2. **Admin mint → Ali:** `safeMint(ali, URI_1)` → NFT **#1** Ali ko, `tokenURI(1) == URI_1`, event `NFTMinted(ali, 1, URI_1)`.
3. **Admin mint → Ahmed:** `safeMint(ahmed, URI_2)` → NFT **#2**, alag URI.
4. **Non-owner mint (Ali):** `safeMint(...)` → **REVERT** `OwnableUnauthorizedAccount(ali)`.
5. **Ali transfer:** Ali NFT #1 Ahmed ko `transferFrom(ali, ahmed, 1)` → ab `ownerOf(1) == ahmed`.
6. **Phase 3 ready:** `transferOwnership(tokenToNFT)` → uske baad admin bhi mint nahi kar sakta; sirf TokenToNFT (valid payment par).

## 11. Input parameters — actual example values
- `safeMint`: `to = ali`, `uri = "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q"` → returns `1`.
- `tokenURI`: `tokenId = 1` → woh ipfs URI.
- `transferFrom`: `from = ali, to = ahmed, tokenId = 1`.

## 12. Expected output
- `totalMinted()` har mint par +1 (1, 2, 3...).
- `ownerOf(1) = ali`, `balanceOf(ali) = 1`.
- `tokenURI(1)` = assign ki gayi IPFS URI.
- Non-owner mint / zero-address / nonexistent token → revert.

## 13. Commands
```bash
forge build
forge test --match-contract KhalidNFTTest -vv
```

## 14. Test cases aur results (ACTUAL — 16/16 PASS)

| Test | Kya check | Result |
|------|-----------|--------|
| `test_NameAndSymbol` | name/symbol | ✅ |
| `test_OwnerIsAdmin` | owner == admin | ✅ |
| `test_TotalMintedStartsAtZero` | start 0 | ✅ |
| `test_OwnerCanMint_AndIdsIncrement` | IDs 1,2 increment | ✅ |
| `test_PerTokenURIStoredSeparately` | alag URI per token | ✅ |
| `test_BalanceOfAndOwnerOf` | balanceOf/ownerOf | ✅ |
| `test_MintEmitsEvent` | NFTMinted event | ✅ |
| `test_NonOwnerCannotMint` | non-owner → revert | ✅ |
| `test_MintToZeroAddressReverts` | to=0x0 → revert | ✅ |
| `test_TokenURINonexistentReverts` | nonexistent token → revert | ✅ |
| `test_OwnerOfNonexistentReverts` | ownerOf nonexistent → revert | ✅ |
| `test_NftTransfer` | holder transfer | ✅ |
| `test_NftApprovalThenTransferByApproved` | approve + transfer | ✅ |
| `test_TransferByNonOwnerNonApprovedReverts` | bina approval → revert | ✅ |
| `test_OwnershipTransferToTokenToNFT` | ownership transfer, admin bypass nahi | ✅ |
| `testFuzz_SequentialUniqueIds` | 256 runs, sequential IDs | ✅ |

```
16 passed; 0 failed; 0 skipped
```

## 15. Common errors aur fixes
| Error | Fix |
|-------|-----|
| `ERC721NonexistentToken(id)` | Token mint hi nahi hua / galat ID |
| `ERC721InvalidReceiver(0x0)` | Zero address ko mint mat karo |
| `ERC721InsufficientApproval` | Pehle `approve` karo ya khud owner se transfer |
| MetaMask me image nahi dikhti | tokenURI metadata JSON par point kare (image par nahi); JSON me `"image": "ipfs://..."` ho; HTTP gateway bhi try karo. Detail Phase 7 me. |

## 16. Security considerations
- ✅ `safeMint` sirf `onlyOwner` — koi user khud NFT mint nahi kar sakta.
- ✅ **URI owner deta hai** (user nahi) → approved artwork hi distribute hoga, arbitrary metadata nahi.
- ✅ tokenId **auto-increment** (user input nahi) → duplicate ya spoof nahi.
- ✅ `_safeMint` zero-address aur non-receiver contracts se bachata hai.
- ✅ Ownership transfer ke baad **admin bypass nahi** (test se confirmed) — Phase 3 ka core security.

## 17. Agle phase se pehle kya seekhna
- `approve` / `allowance` (ERC20) + `transferFrom` — TokenToNFT user se 5 KHC kaise khinchega.
- **SafeERC20** kyun use karte hain.
- **ReentrancyGuard** kya hai aur kab chahiye.
- Ownership transfer sequence: deploy NFT → deploy TokenToNFT → `nft.transferOwnership(tokenToNFT)`.

---

## ✅ Phase 2 Status: COMPLETE — 16/16 tests passing
**Next:** Phase 3 — `TokenToNFT.sol` (5 KHC → 1 NFT, SafeERC20, reentrancy guard, ownership transfer).
