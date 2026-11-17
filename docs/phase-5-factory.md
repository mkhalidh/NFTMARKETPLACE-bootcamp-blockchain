# Phase 5 (Factory) — NFTFactory.sol

> **Contract:** `src/NFTFactory.sol` · **Tests:** `test/NFTFactory.t.sol`
> **Result:** ✅ 24/24 factory tests (full suite **90/90**, 0 regressions) · **NOT deployed to Sepolia yet**

---

## 0. Naye terms

- **Factory Contract** = Ek contract jo *doosre contracts deploy karta hai*. Jaise ek "machine jo machinein banati hai".
- **`new` keyword** = Solidity me `new ContractName(args)` ek bilkul naya contract blockchain par deploy karta hai aur uska address deta hai.
- **Registry** = On-chain list/record. Yahan: har bane project ke addresses store.
- **Dynamic deployment** = Runtime par (jab koi call kare) contracts deploy karna, pehle se fix nahi.

---

## 1. Factory Contract kya hota hai aur zaroorat kyun padi?

Pehle hamara system **sirf ek** Khalid project ke liye tha (KHC token, KNFT, ek TokenToNFT). Instructor ab chahta hai ke **koi bhi user apna project** bana sake — apna token name/symbol/supply, apni NFT collection, apni price, apna USDC rate.

Agar har project ke liye hum manually 3 contracts deploy karein, bohat mehnat. **Factory** ye automate karti hai: ek `createProject(...)` call, aur teenon contracts deploy + connect + ownership set — sab ek transaction me.

---

## 2. `new` se contracts deploy + constructor parameters forward

```solidity
KhalidToken tokenC = new KhalidToken(creator, "Khalid Token", "KHC", 1_000_000e18);
```
- `new KhalidToken(...)` → naya ERC20 deploy.
- Jo arguments diye (`creator`, name, symbol, supply) → wo seedha us contract ke **constructor** me chale jate hain (forward ho jate hain).
- Return: naye contract ka instance/address.

Factory teen `new` calls karti hai (ERC20, ERC721, TokenToNFT), phir unhe connect karti hai.

---

## 3. `msg.sender` ka masla (SABSE AHEM) — beginner Roman Urdu

**Problem:** Jab factory ke andar `new KhalidToken(...)` chalta hai, us naye contract ke constructor me **`msg.sender` = factory ka address** hota hai — kyunke *factory* ne usay deploy kiya, external wallet ne nahi.

Agar KhalidToken `Ownable(msg.sender)` likhta, to owner **factory** ban jaati — **GALAT**! Phir user apne hi token ka admin na hota.

**Solution:** Hum har contract ko **`initialOwner` explicitly** pass karte hain. Factory ke andar:
```solidity
address creator = msg.sender;  // YAHAN msg.sender = asli external wallet (jisne factory call ki)
new KhalidToken(creator, ...); // owner = creator, factory nahi ✅
```
`createProject` ko user **seedha** call karta hai, isliye uske andar `msg.sender` = user ka wallet. Usay `creator` me pakad kar aage bhejte hain.

> **Yaad rakho:** Deploy karne wale (factory) aur asli maalik (creator) alag ho sakte hain. Isiliye `Ownable(msg.sender)` kabhi blindly mat likho jab contract factory se deploy ho — hamesha explicit owner do.

---

## 4. Dynamic ownership — kaise set hui

```
creator = msg.sender  (external wallet)

1. new KhalidToken(creator, ...)              → ERC20 owner  = creator ✅
2. new KhalidNFT(address(this), ...)          → NFT owner    = factory (TEMP)
3. new TokenToNFT(creator, token, nft, usdc, price, rate)  → owner = creator ✅
4. nftC.transferOwnership(address(t2nC))      → NFT owner    = TokenToNFT ✅
```

**Natija:**
| Contract | Owner |
|----------|-------|
| KhalidToken | creator |
| TokenToNFT | creator |
| KhalidNFT | TokenToNFT |
| **Factory** | **kuch nahi** (sab transfer/assign kar diya) |

NFT ko pehle factory ka owner banaya taake **factory step 4 me ownership transfer kar sake** (transferOwnership `onlyOwner` hai). Iske baad factory kuch own nahi karti.

---

## 5. Complete workflow: Factory → ERC20 → ERC721 → TokenToNFT

```mermaid
sequenceDiagram
    actor User as Creator (wallet)
    participant F as NFTFactory
    participant T as KhalidToken (ERC20)
    participant N as KhalidNFT (ERC721)
    participant P as TokenToNFT

    User->>F: createProject(params)
    F->>T: new KhalidToken(creator, name, sym, supply)
    F->>N: new KhalidNFT(factory, nftName, nftSym)
    F->>P: new TokenToNFT(creator, T, N, usdc, price, rate)
    F->>N: transferOwnership(P)
    F-->>User: (T, N, P) addresses + ProjectCreated event
    Note over User,P: Creator phir: depositKHCInventory + addMetadataURIs
```

---

## 6. Functions — purpose, source, params, output

| Function | Source | Purpose | Output |
|----------|--------|---------|--------|
| `createProject(ProjectParams p)` | **Custom** | 3 contracts deploy + connect + ownership + registry + event | `(token, nft, tokenToNFT)` addresses |
| `projectCount()` | **Custom** view | Kitne projects bane | `uint256` |
| `getProject(id)` | **Custom** view | Ek project ki detail | `Project{creator,token,nft,tokenToNFT}` |
| `getProjectsByCreator(addr)` | **Custom** view | Kisi creator ke project IDs | `uint256[]` |

**ProjectParams:** tokenName, tokenSymbol, initialSupplyWholeTokens, nftName, nftSymbol, nftPriceTokens, khcPerUsdc, usdc.

---

## 7. Inventory — factory auto-deposit kyun NAHI karti (honest)

Factory poori KHC supply **creator** ko mint karti hai → **factory ke paas 0 KHC**. `depositKHCInventory` tokens `transferFrom` karta hai caller se — factory ke paas dene ko kuch nahi. Isliye:

> **Creator ko khud, baad me:** `token.approve(t2n, amount)` → `t2n.depositKHCInventory(amount)` → `t2n.addMetadataURIs([...])` karne hote hain (dono `onlyOwner`, creator hi owner hai).

Deploy script (jo creator hi chalata hai) ye steps automatically karta hai — lekin ye **creator** kar raha hota hai, factory nahi. **Main jhooth nahi bolta ke factory khud inventory deti hai.**

---

## 8. Existing constructors me kya badla (minimum changes)

| Contract | Pehle | Ab |
|----------|-------|-----|
| `KhalidToken` | `(initialOwner)` — name/symbol/supply hardcoded | `(initialOwner, name, symbol, initialSupply)` |
| `KhalidNFT` | `(initialOwner)` — name/symbol hardcoded | `(initialOwner, name, symbol)` |
| `TokenToNFT` | `(owner, khc, nft, usdc)` — price/rate constant | `(owner, khc, nft, usdc, nftPriceTokens, initialRate)` |

Baaki poori functionality (mint auth, SafeERC20, ReentrancyGuard, USDC flow, etc.) **bilkul same** — Phase 1–4 tests update karke (naye constructor args) confirm kiya: sab pass.

---

## 9. Example — Ali aur Ahmed, do alag projects

- **Ali** `createProject("Ali Token"/"ALT"/500,000, ...)` → ALT token (owner Ali), uski NFT collection, uska TokenToNFT (owner Ali).
- **Ahmed** `createProject("Ahmed Token"/"AHT"/1,000,000, ...)` → bilkul alag AHT token (owner Ahmed), alag NFT, alag TokenToNFT.
- Ali, Ahmed ke token par mint nahi kar sakta (owner Ahmed). ✅
- Ahmed ke paas ALT me 0 balance, Ali ke paas AHT me 0. ✅ (isolation)
- Registry me dono projects, `projectCount() == 2`.

---

## 10. Test cases aur results (ACTUAL — 24/24, suite 90/90)

| # | Test | Result |
|---|------|--------|
| 1 | `test_CreatesAllThreeContracts` | ✅ |
| 2 | `test_ProjectTokenNameSymbol` | ✅ |
| 3 | `test_ProjectNFTNameSymbol` | ✅ |
| 4 | `test_InitialSupplyToCreator` | ✅ |
| 5 | `test_ConfigurableNFTPrice` | ✅ |
| 6 | `test_ConfigurableRate` | ✅ |
| 7 | `test_ERC20OwnerIsCreator` | ✅ |
| 8 | `test_TokenToNFTOwnerIsCreator` | ✅ |
| 9 | `test_NFTOwnerIsTokenToNFT` | ✅ |
| 10 | `test_FactoryRetainsNoOwnership` | ✅ |
| 11 | `test_TwoUsersIndependentProjects` | ✅ |
| 12 | `test_CrossProjectIsolation_BalancesSeparate` | ✅ |
| 13 | `test_UserCannotMintAnotherProjectsERC20` | ✅ |
| 14 | `test_UserCannotMintNFTDirectly` | ✅ |
| 15 | `test_SuccessfulPaymentProducesOneNFT` | ✅ |
| 16 | `test_BuyNFT_WithoutAllowanceReverts` | ✅ |
| 17 | `test_InvalidParams_*` (ZeroUSDC/Supply/Price/Rate/EmptySymbol) | ✅ (5) |
| 18 | `test_RegistryStoresCorrectAddresses` | ✅ |
| 19 | `test_ProjectCreatedEventEmitted` | ✅ |
| 20 | `test_USDCPurchaseWithProjectToken` | ✅ |

```
NFTFactory: 24 passed · Full suite: 90 passed; 0 failed
```

## 11. Gas & security considerations

- **Gas:** `createProject` ek tx me 3 contracts deploy karta — bhaari (testnet par ~5-8M gas, Sepolia block limit ~30M, theek hai). Agar bohat zyada ho jaye to future me minimal-proxy (clones) consider ho sakta — abhi zaroorat nahi.
- **Security:**
  - ✅ Explicit `initialOwner` har jagah → factory kabhi admin nahi banti.
  - ✅ Cross-project isolation — har token/NFT/t2n alag.
  - ✅ User doosre project ka token mint nahi kar sakta (onlyOwner).
  - ✅ NFT mint abhi bhi payment pe (direct safeMint sirf TokenToNFT).
  - ✅ Invalid params revert (zero usdc/supply/price/rate/symbol).
  - ✅ Phase 1–4 ki saari security (SafeERC20, ReentrancyGuard, atomic rollback) barqarar.

## 11.5. Frontend implications (Phase 6 planning)

Factory ki wajah se frontend me ek **Admin / Create Project** screen add hoga:
- Inputs: token name/symbol, initial supply, NFT collection name/symbol, NFT price, USDC rate.
- `NFTFactory.createProject(params)` ko ethers.js + MetaMask se call karega.
- Deploy ke baad naye 3 addresses dikhayega (event `ProjectCreated` ya return se).
- **Multi-project support:** registry (`projectCount`/`getProject`) se saare projects list honge; user kisi bhi project ka token buy / NFT purchase kar sakega — sirf Khalid hardcoded nahi.
- Creator ko reminder: project banne ke baad `depositKHCInventory` + `addMetadataURIs` karna hoga (factory ye nahi karti).

## 12. Deployment procedure (Phase 5 deploy doc dekho)
`script/Deploy.s.sol` ab: NFTFactory deploy → `createProject(Khalid params)` → creator inventory + metadata. Details + commands: [`phase-5-deployment.md`](phase-5-deployment.md). **Broadcast abhi nahi** (aap review ke baad karenge).

---

## ✅ Phase 5 (Factory) Status: COMPLETE — 24/24 (suite 90/90)
**Next:** Aapke review ke baad real Sepolia deploy, phir Phase 6 frontend (ab Create-Project UI bhi).
