# Phase 7 — Backend & IPFS

> **Decision:** **Koi alag Node/Express backend NAHI banaya** — kyunke iski zaroorat nahi. Jo kaam backend karta woh (a) smart contracts on-chain karte hain, ya (b) frontend seedha IPFS se karta hai. Aapki tech-stack me bhi likha tha: "Do not create a separate backend unless a specific feature requires it." Koi aisa feature nahi nikla.

---

## 0. Naye terms
- **IPFS** = Decentralized file storage. File ka address uske content se banta (CID). `ipfs://<CID>`.
- **Pinata** = Ek service jo aapki files ko IPFS par "pin" (host) rakhti.
- **Metadata JSON** = Ek chhoti JSON file jisme NFT ka `name`, `description`, aur **`image`** (tasveer ka ipfs link) hota. NFT ka `tokenURI` isi JSON par point karta.
- **Gateway** = `ipfs://` ko browser me khene ke liye `https://ipfs.io/ipfs/<CID>` (ya Pinata gateway).

---

## 1. On-chain vs Off-chain (kya kahan)
| Kaam | Kahan | Kyun |
|------|-------|------|
| Payment validation (USDC, 5 KHC) | **On-chain** (TokenToNFT) | Trust-minimized; frontend fake nahi kar sakta |
| NFT minting + ownership | **On-chain** (TokenToNFT owns NFT) | Authoritative |
| Project registry (sab projects) | **On-chain** (NFTFactory) | Frontend seedha read karta |
| Balances, allowances, prices | **On-chain reads** (ethers) | Live, bharosemand |
| NFT **image + metadata JSON** | **Off-chain (IPFS/Pinata)** | Blockchain par badi files mehngi; IPFS sasta + permanent |
| Metadata **render** (dikhana) | **Frontend** (ipfs→gateway) | Read-only, koi server nahi chahiye |

## 2. Metadata JSON ka shape (ERC-721 standard)
```json
{
  "name": "Khalid NFT #1",
  "description": "A Foundry-minted NFT.",
  "image": "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy"
}
```
- Contract ka `tokenURI(id)` is **JSON** ki ipfs URI deta hai (image ki nahi).
- Wallet/gallery is JSON ko parh kar `image` field se tasveer dikhate hain.

## 3. Metadata kaise banayein (Pinata — 2 tareeqe)

### Tareeqa A — Pinata web app (sabse aasan, koi code nahi)
1. [pinata.cloud](https://pinata.cloud) par login.
2. **Upload → File:** apni NFT image upload karo → image CID milega → `ipfs://<imageCID>`.
3. Ek `metadata.json` banao (upar wala shape, `image` me apna imageCID daalo).
4. **Upload → File:** woh `metadata.json` upload karo → metadata CID → `ipfs://<metadataCID>`.
5. Yehi `ipfs://<metadataCID>` project ke **admin panel → "Register NFT metadata URIs"** me daalo (ek per line).

### Tareeqa B — Chhoti local script (optional, agar bahut saari NFTs ho)
`PINATA_JWT` (secret) **sirf local terminal / server-side** me, kabhi frontend me nahi. Example (Node, local only):
```js
// scripts/pin.mjs — RUN LOCALLY ONLY. Never ship PINATA_JWT to the browser.
const jwt = process.env.PINATA_JWT
// 1) POST image to https://api.pinata.cloud/pinning/pinFileToIPFS
// 2) build metadata JSON with the returned image CID
// 3) POST metadata JSON the same way -> returns metadata CID
// 4) print ipfs://<metadataCID> to paste into the admin panel
```
> Ye script aap apne computer par chalayenge. Secret `.env` me (git-ignored), browser me nahi.

## 4. MetaMask me image nahi dikhti? (troubleshooting — aapka pichla masla)
| Wajah | Fix |
|-------|-----|
| `tokenURI` image par point kar raha (JSON par nahi) | tokenURI **metadata JSON** par ho, jisme `image` field ho |
| `ipfs://` wallet render nahi karta | Public gateway try karo: `https://ipfs.io/ipfs/<CID>`. Hamara frontend ye conversion khud karta (`ipfsToHttp`) |
| JSON ka content-type galat | Pinata se JSON as `application/json` upload; valid JSON ho |
| CID propagate nahi hua | Thoda wait; dusra gateway try (`cloudflare-ipfs.com`, Pinata gateway) |
| Image bahut badi | Chhoti optimized image (PNG/JPG/WebP) use karo |

## 5. Security
- 🔒 **`PINATA_JWT` kabhi `VITE_` me nahi** (woh browser me chala jata). Sirf local/server.
- ✅ Frontend sirf **public read** karta (ipfs gateway, on-chain reads) — koi secret nahi.
- ✅ Metadata **admin-approved** (owner `addMetadataURIs` se register karta); buyer arbitrary URI nahi de sakta (Phase 3 Option B).

## 6. Agar future me backend chahiye ho (abhi nahi)
- Agar aap chaho ke users UI se **image upload** karein (apne JWT ke baghair), to ek chhota serverless function (Vercel Functions) banana padega jo server-side Pinata JWT se pin kare. **Abhi scope me nahi** — admin khud Pinata se pin karke URIs register karta.

---

## ✅ Phase 7 Status: COMPLETE — no backend needed; IPFS/Pinata flow documented
**Next:** Phase 8 — end-to-end testing on Sepolia + Vercel deploy.
