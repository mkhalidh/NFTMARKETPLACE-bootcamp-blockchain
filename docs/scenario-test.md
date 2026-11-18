# Scenario Test — "Admin launches an NFT project, a user buys"

> Ek poori kahani (end-to-end) — website par step-by-step. Do kirdar:
> - **ADMIN = Khalid** → wallet `0x8951…67b0` (project banata + manage karta)
> - **USER (buyer) = Ali** → wallet `0x7099…79C8` (USDC se token → token se NFT)
>
> Setup: Anvil + `setup-local.sh` chalao, frontend `npm run dev`, MetaMask Anvil network.
> Account switch ke baad atke to: MetaMask → Settings → Advanced → **Clear activity tab data** → refresh.

---

## 🎬 KAHANI

**Khalid** ek NFT collection launch karna chahta hai. Woh apna token (KHC) banata hai, NFT collection set karta hai, aur log USDC deke uske token khareed kar NFT mint karte hain. **Ali** ek buyer hai.

---

## PART 1 — ADMIN (Khalid) project banata hai

> MetaMask me **Khalid (0x8951)** select karo + connect.

| # | Action (website par) | Input | Expected ✅ |
|---|---|---|---|
| 1.1 | `Create` tab kholo | — | Create form + live schematic preview |
| 1.2 | Form bharo | Token: `Khalid Token`/`KHC`, Supply `1000000`, Collection: `Khalid NFT Collection`/`KNFT`, Price `5`, Rate `10` | Preview me wiring + price/rate/supply update ho |
| 1.3 | **Deploy project** → MetaMask confirm | — | "Project deployed" + 3 addresses (Token/NFT/Sale) |
| 1.4 | **Open project** | — | Project page khule; **"You're the admin" banner** dikhe |

> *(Ya pehle se deployed Khalid project use karo — `setup-local.sh` ne bana diya hai.)*

---

## PART 2 — ADMIN dukaan STOCK karta hai

> Abhi project **khaali** hai (inventory 0, available 0) — Khalid isay bharता hai.

| # | Action | Input | Expected ✅ |
|---|---|---|---|
| 2.1 | `Admin` tab → Khalid project | — | Admin controls dikhein (sirf owner ko) |
| 2.2 | **Deposit token inventory** → Approve → Deposit | `10000` | "Inventory deposited"; Inventory = 10,000 KHC |
| 2.3 | **Register NFT metadata** | `ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q` | "Metadata registered"; Available NFTs = 1 (ya zyada) |
| 2.4 | *(optional)* **Update rate** | `10` | "Rate updated"; 1 USDC = 10 KHC |

➡️ **Ab dukaan ready:** tokens bikne ko, NFT mint hone ko.

---

## PART 3 — USER (Ali) USDC se TOKEN khareedta hai

> MetaMask me **Ali (0x7099)** par switch karo → page refresh → connect.

| # | Action | Input | Expected ✅ |
|---|---|---|---|
| 3.1 | `Explore` → Khalid NFT Collection → kholo | — | Project page; **admin controls GAYAB** (Ali owner nahi) |
| 3.2 | **Buy KHC** panel → amount daalo | `1` USDC | "You receive **10 KHC**" |
| 3.3 | **Approve USDC** → confirm | — | "USDC approved" |
| 3.4 | **Buy KHC** → confirm | — | "KHC received"; Ali ka USDC 10,000 → 9,999; KHC +10 |

➡️ Ali ke paas ab **10 KHC** hai. (USDC Khalid ke sale-treasury me jama ho gaya.)

---

## PART 4 — USER (Ali) TOKEN se NFT khareedta hai

| # | Action | Input | Expected ✅ |
|---|---|---|---|
| 4.1 | **Mint an NFT** panel | — | Price 5 KHC dikhe |
| 4.2 | **Approve 5 KHC** → confirm | — | "Approved" |
| 4.3 | **Mint NFT** → confirm | — | "NFT minted"; Ali KHC 10 → 5 |
| 4.4 | Scroll → **My NFTs** | — | **1 owned** — KNFT #1 (Metadata on IPFS) |

➡️ **Ali ko NFT mil gaya** — poora cycle complete: USDC → KHC → NFT. ✅

---

## PART 5 — ADMIN apni kamai nikalta hai (optional)

> MetaMask wapas **Khalid (0x8951)** par.

| # | Action | Input | Expected ✅ |
|---|---|---|---|
| 5.1 | `Admin` → Khalid → **Withdraw USDC** | `1` | USDC Khalid ke wallet me (buyers ka paisa) |
| 5.2 | *(optional)* **Withdraw KHC** | koi amount | Collected/inventory KHC nikal jaye |

---

## PART 6 — SECURITY checks (scenario ke andar)

| # | Check | Expected ✅ |
|---|---|---|
| 6.1 | Ali (buyer) `Admin` tab khole | "You don't own any projects" — admin nahi ban gaya |
| 6.2 | Ali kisi khaali/bina-USDC account se Buy kare | "Not enough USDC" / blocked |
| 6.3 | NFT sirf payment par mila (bina 5 KHC ke nahi) | Mint tabhi jab 5 KHC pay ho |
| 6.4 | Ali ne apni marzi ki NFT image nahi di | Sirf Khalid ke approved metadata mint hue |

---

## PART 7 — DOOSRA PROJECT (dynamic ownership proof)

| # | Action | Expected ✅ |
|---|---|---|
| 7.1 | **Ali** apne wallet se `Create` → naya project (`Ali Token`/`ALT`…) deploy | Ali us naye project ka **admin** |
| 7.2 | Ali `Admin` tab | Naya ALT project dikhe (Khalid wala nahi) |
| 7.3 | Khalid, Ali ke ALT project ka admin? | **Nahi** — har project independent |

---

## ✅ Scenario PASS tab jab:
- Khalid ne project banaya + stock kiya (inventory + metadata + rate).
- Ali ne **USDC → KHC → NFT** poora cycle kiya, NFT mila.
- Admin controls sirf owner ko; buyer admin nahi bana.
- Har project ka apna independent admin.
- Khalid ne USDC withdraw kiya (kamai).

> Koi step ❌ ho → PART + step number + screenshot bhejo.
