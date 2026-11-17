# Phase 6 — React Frontend (NFT Foundry DApp)

> **Location:** `frontend/` · **Stack:** React + Vite + JavaScript + Tailwind + ethers.js v6 + GSAP + lucide-react
> **Status:** ✅ Built, compiles clean, responsive (desktop + mobile). Reads live from Sepolia once `VITE_FACTORY_ADDRESS` is set. **Nothing deployed yet** (contracts pending Phase 5 broadcast).

---

## 0. Naye terms

- **Vite** = Fast React build tool / dev server.
- **Provider / Signer (ethers v6)** = Provider = blockchain se *parhne* ka connection; Signer = transactions *sign/bhejne* wala (wallet). `BrowserProvider(window.ethereum)` MetaMask se judta hai.
- **ABI** = Contract ka "menu" — konse functions hain + unke types. Frontend isi se contract call karta.
- **ipfs:// → gateway** = IPFS URI ko browser me dikhane ke liye `https://ipfs.io/ipfs/<cid>` me badalte hain.

---

## 1. Kya banaya
Ek **modern, minimal, premium** Web3 DApp jisse koi bhi apna project (token + NFT + sale) deploy kare, explore kare, aur NFT khareede.

## 2. Design direction — "The Foundry" (approved)
- **Aesthetic:** machined-instrument minimalism (Linear / Teenage Engineering craft reference), NOT generic crypto-SaaS.
- **Palette:** graphite ink `#0F1113` ground, ek **molten `#FF5A1F`** accent (sirf live/action), cool secondary text. Koi purple/gradient/glow nahi.
- **Fonts (Google):** **Inter** (UI/body) + **JetBrains Mono** (addresses & numbers = data).
- **Signature:** **ownership schematic** — `You → Token`, `You → Sale → mints → NFTs` — jo Create form me live wire-up hoti hai. Ye hamari Phase-5 architecture ko visible banata hai.
- **Layout:** open canvas (nested cards nahi), bahut negative space, editorial hairline rows (generic 01/02/03 card-grid nahi).

## 3. Konsi requirement solve karti hai
- Mandatory: React + ethers + MetaMask frontend. Additional: multi-project Create UI (factory).

## 4. Files (frontend/)
| File | Role |
|------|------|
| `index.html` · `vite.config.js` · `tailwind.config.js` · `postcss.config.js` | Build + design tokens |
| `vercel.json` | SPA routing rewrites for Vercel |
| `.env.example` | Public config template (VITE_*) — **no secrets** |
| `src/main.jsx` · `App.jsx` | App shell, router (lazy routes), providers |
| `src/index.css` | Theme, browser surfaces (scrollbar/selection/caret/focus), reduced-motion |
| `src/config/abis.js` · `contracts.js` | Hand-written minimal ABIs + chain config |
| `src/lib/wallet.jsx` | Wallet context (connect, Sepolia detect/switch, signer) |
| `src/lib/toast.jsx` | Transaction feedback (pending/success/error + Etherscan link) |
| `src/lib/format.js` | `shortAddress`, `formatAmount`, `readableError` |
| `src/hooks/chain.js` | `useProjects`, `useProject`, `runTx` (parallel reads) |
| `src/components/*` | ui (Button/Input/Field/AddressChip/Skeleton), Nav, WalletButton, Schematic, ProjectPlate, states |
| `src/pages/*` | Landing, Explore, CreateProject, ProjectDetail, NotFound |

## 5. Pages & interactions
| Page | Kya karta hai |
|------|---------------|
| **Landing** (`/`) | Hero + how-it-works + "every project is its own economy". GSAP entrance (reduced-motion safe). No fake stats. |
| **Explore** (`/explore`) | `factory.projectCount()` + `getProject()` se live projects read; spec-plates; skeleton loaders; empty/not-configured/error states. |
| **Create** (`/create`) | Sectioned form (token name/symbol/supply, NFT name/symbol/price, USDC rate). Live schematic preview. `factory.createProject()` → `ProjectCreated` event se naye addresses → project page. |
| **Project** (`/project/:id`) | Spec, **Buy token** (USDC→token, approve+buy), **Mint NFT** (approve+buy), **My NFTs**, **Admin controls** (deposit inventory, register metadata, set rate, withdraw) — sirf owner ko. |
| **404** | Custom not-found + back link. |

**Wallet flow:** Connect MetaMask → Sepolia detect → galat network par "Switch to Sepolia" → balances read → approve → transact → toast (pending/success/fail + Etherscan). Payment validation **sirf on-chain** (frontend fake success kabhi nahi dikhata).

## 6. Security
- Sirf **public** config `VITE_*` me (addresses). **Koi private key / Pinata secret frontend me nahi.**
- Payment + mint authority smart contracts par; frontend sirf calls karta.
- `readableError` wallet errors ko honest human messages me badalta (koi `alert()` nahi).

## 7. Commands
```bash
cd frontend
npm install
cp .env.example .env     # VITE_FACTORY_ADDRESS deploy ke baad bharein
npm run dev              # local dev (http://localhost:5173)
npm run build            # production build (dist/)
npm run preview          # serve the build
```

## 8. Test / build results (actual)
```
npm run build → ✓ built, 1746 modules, route-split chunks
  (ethers + gsap apne alag chunks; pages lazy-loaded)
Console: clean (no JS errors)
Responsive: desktop (1440) + mobile (390) verified via screenshots
```

## 9. Vercel deployment (Phase 8 me live)
1. GitHub repo Vercel se import.
2. Root directory: `frontend`. Framework: Vite. Build: `npm run build`, output `dist`.
3. Environment variables (Vercel dashboard): `VITE_FACTORY_ADDRESS`, `VITE_USDC_ADDRESS`, `VITE_CHAIN_ID`, optional `VITE_SEPOLIA_RPC_URL`.
4. `vercel.json` SPA rewrites already included.

## 10. Common errors & fixes
| Problem | Fix |
|---------|-----|
| "Factory address not set" state | Deploy contracts (Phase 5), add `VITE_FACTORY_ADDRESS` to `.env` |
| Wallet wrong network | App dikhata hai "Switch to Sepolia" button |
| NFT image MetaMask me nahi dikhti | tokenURI → metadata JSON jisme `image: ipfs://...` ho; gateway fallback (Phase 7) |

## 11. Security considerations
- `.env` git-ignored; sirf `.env.example` commit. No `VITE_` secret.
- IPFS media public gateway se render (read-only).
- Smart contracts authoritative — frontend trust-minimized.

## 12. Agle phase se pehle
- IPFS/Pinata se metadata JSON ka shape (`name`, `description`, `image`) — Phase 7.
- Deploy + addresses `.env` me — phir Explore/Project pages live data dikhayenge.

---

## ✅ Phase 6 Status: COMPLETE (design approved) — build clean, responsive, honest states
**Next:** Phase 7 (IPFS/metadata) + Phase 8 (end-to-end on Sepolia + Vercel).
