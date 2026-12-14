# NFT Marketplace Bootcamp DApp

A full-stack Web3 marketplace where creators launch independent ERC-20 and ERC-721 projects, users buy project tokens with USDC, and those tokens are exchanged for unique NFTs with approved metadata.

## Run the Project Locally

### Prerequisites

Install the following tools before starting:

- Git
- [Foundry](https://getfoundry.sh/) (`forge`, `anvil`, and `cast`)
- Node.js 18 or newer
- npm
- MetaMask
- Git Bash or WSL on Windows for the optional setup shell script

### 1. Clone the Repository

The smart-contract libraries are Git submodules, so clone recursively:

```bash
git clone --recurse-submodules https://github.com/mkhalidh/NFTMARKETPLACE-bootcamp-blockchain.git
cd NFTMARKETPLACE-bootcamp-blockchain
```

If the repository was cloned without submodules, run:

```bash
git submodule update --init --recursive
```

### 2. Build and Test the Smart Contracts

```bash
forge build
forge test
```

The repository contains 90 Foundry test functions covering the ERC-20 token, ERC-721 NFT, payment engine, factory, permissions, failures, reentrancy, and fuzz cases.

### 3. Start a Local Blockchain

Open the first terminal and run:

```bash
anvil
```

Keep this terminal running. Anvil provides a local blockchain at `http://127.0.0.1:8545` with chain ID `31337`.

### 4. Deploy the Local Contracts

Open a second terminal in the project root.

The easiest setup command is:

```bash
bash script/setup-local.sh
```

To make your own MetaMask address the project admin and fund it with local test assets:

```bash
bash script/setup-local.sh 0xYourMetaMaskAddress
```

The script deploys:

- MockUSDC
- NFTFactory
- KhalidToken
- KhalidNFT
- TokenToNFT

It also deposits KHC inventory, registers demo NFT metadata, funds local buyers, and writes the deployed addresses to `deployments/local.json`.

If Bash is unavailable, run the deployment directly:

```bash
forge script script/DeployLocal.s.sol \
  --rpc-url http://127.0.0.1:8545 \
  --broadcast \
  --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

The displayed key is Anvil's public local-development key. Never use it on a live network.

### 5. Configure the Frontend

Open a third terminal:

```bash
cd frontend
npm ci
cp .env.example .env
```

PowerShell alternative:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

Update `frontend/.env` with the addresses printed by the setup script or stored in `deployments/local.json`:

```env
VITE_CHAIN_ID=31337
VITE_FACTORY_ADDRESS=<NFTFactory address>
VITE_USDC_ADDRESS=<MockUSDC address>
```

`PINATA_JWT` is optional. Without it, the development server stores uploaded NFT images and metadata under `frontend/public/nft/`.

### 6. Start the Frontend

```bash
npm run dev
```

Open `http://localhost:5173`.

### 7. Connect MetaMask to Anvil

Add a custom MetaMask network:

| Setting | Value |
| --- | --- |
| Network name | Anvil Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency symbol | `ETH` |

Import one of the test accounts printed by Anvil. These accounts and keys are for local development only.

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Smart contracts | Solidity `0.8.28` | ERC-20, ERC-721, sale engine, and factory logic. |
| Contract framework | Foundry | Compilation, tests, local chain, scripts, and contract interaction. |
| Contract libraries | OpenZeppelin Contracts `5.7.0` | Audited ERC standards, ownership, SafeERC20, and reentrancy protection. |
| Local blockchain | Anvil | Fast local EVM with funded test accounts. |
| Testnet | Ethereum Sepolia | Target network for public test deployment. |
| Payments | Circle USDC / MockUSDC | Buyers exchange USDC for project ERC-20 tokens. |
| Frontend | React `18` | Component-based user interface. |
| Build tool | Vite `5` | Development server, production build, and local upload middleware. |
| Styling | Tailwind CSS `3` | Responsive UI styling. |
| Blockchain client | ethers.js `6` | Wallet connection and contract reads/writes. |
| Routing | React Router `6` | Landing, explore, create, project, admin, and 404 routes. |
| Animation and icons | GSAP and Lucide React | Interface motion and icons. |
| NFT storage | IPFS through Pinata | NFT image and metadata storage for configured environments. |
| Wallet | MetaMask | Account connection, network switching, and transaction signing. |
| Hosting config | Vercel | Frontend deployment configuration. |

## Architecture

```mermaid
flowchart TD
    A([Creator Wallet]) -->|createProject| B[NFTFactory]
    B --> C[Project ERC20 Token]
    B --> D[Project ERC721 NFT]
    B --> E[TokenToNFT Sale Engine]
    D -->|Ownership transferred| E
    A -->|Deposit token inventory| E
    A -->|Register approved NFT metadata| E
    F([Buyer Wallet]) -->|Pay USDC| E
    E -->|Send project tokens| F
    F -->|Pay project tokens| E
    E -->|Mint unique NFT| F
    G[React + ethers.js Frontend] --> B
    G --> E
    G --> H[MetaMask]
    I[Pinata / Local Metadata] -->|Metadata URI| E
```

## User Workflow

1. A creator connects MetaMask and launches a project through `NFTFactory`.
2. The factory deploys a new ERC-20 token, ERC-721 collection, and TokenToNFT sale contract.
3. The creator receives the initial ERC-20 supply and becomes the project administrator.
4. The NFT contract ownership is transferred to TokenToNFT so NFTs can only be minted through the purchase flow.
5. The creator deposits ERC-20 inventory and registers NFT metadata URIs.
6. A buyer pays USDC to receive project tokens.
7. The buyer approves the NFT price in project tokens and calls `buyNFT()`.
8. TokenToNFT collects the payment and mints the next approved NFT to the buyer.

## Smart Contract Codebase

### `src/NFTFactory.sol`

Deploys and connects a complete independent project in one `createProject()` transaction.

- Creates a configurable ERC-20 token.
- Creates a configurable ERC-721 collection.
- Creates a project-specific TokenToNFT payment engine.
- Transfers NFT ownership to TokenToNFT.
- Records every project in an on-chain registry.
- Tracks projects by creator address.
- Leaves project ownership with the creator instead of the factory.

### `src/KhalidToken.sol`

Configurable ERC-20 project currency.

- Custom name, symbol, owner, and initial supply.
- Uses 18 decimals.
- Mints the initial supply to the project creator.
- Allows only the owner to mint additional tokens.

### `src/KhalidNFT.sol`

Configurable ERC-721 NFT collection with per-token metadata.

- Sequential token IDs beginning at `1`.
- Stores individual IPFS metadata URIs.
- Allows only the owner to mint.
- Emits `NFTMinted` for every new NFT.
- Ownership is transferred to TokenToNFT during project creation.

### `src/TokenToNFT.sol`

Project payment, inventory, metadata, and NFT minting engine.

- Converts USDC amounts into project-token amounts with decimal-aware math.
- Sells project tokens from deposited inventory.
- Charges a configurable token price for each NFT.
- Consumes approved metadata URIs in order.
- Uses `SafeERC20` for token transfers.
- Uses `ReentrancyGuard` on purchase functions.
- Allows only the owner to manage inventory, rates, metadata, and treasury withdrawals.

## Frontend Codebase

### Pages

| File | Route | Purpose |
| --- | --- | --- |
| `frontend/src/pages/Landing.jsx` | `/` | Project introduction and primary navigation. |
| `frontend/src/pages/Explore.jsx` | `/explore` | Reads the factory registry and lists created projects. |
| `frontend/src/pages/CreateProject.jsx` | `/create` | Collects project settings and calls `NFTFactory.createProject()`. |
| `frontend/src/pages/ProjectDetail.jsx` | `/project/:id` | Displays a project, token purchase, NFT purchase, owned NFTs, and admin controls. |
| `frontend/src/pages/AdminDashboard.jsx` | `/admin` | Shows creator-owned projects and administration options. |
| `frontend/src/pages/NotFound.jsx` | `*` | Fallback page for unknown routes. |

### Components and Utilities

| Path | Purpose |
| --- | --- |
| `frontend/src/components/Nav.jsx` | Main navigation and wallet access. |
| `frontend/src/components/WalletButton.jsx` | MetaMask connection and account state. |
| `frontend/src/components/AdminPanel.jsx` | Inventory, metadata upload, rate, and treasury controls. |
| `frontend/src/components/ProjectPlate.jsx` | Reusable project display component. |
| `frontend/src/components/Schematic.jsx` | Visual contract relationship diagram. |
| `frontend/src/components/ui.jsx` | Shared buttons, inputs, loaders, and UI primitives. |
| `frontend/src/components/states.jsx` | Empty, loading, error, and footer states. |
| `frontend/src/hooks/chain.js` | Contract reads, transaction helpers, and chain data hooks. |
| `frontend/src/lib/wallet.jsx` | Wallet context, network switching, and provider management. |
| `frontend/src/config/contracts.js` | Anvil/Sepolia network settings and public contract addresses. |
| `frontend/src/config/abis.js` | Contract ABI definitions used by ethers.js. |
| `frontend/vite.config.js` | Vite build plus dev-only Pinata/local NFT upload middleware. |

## Other Project Folders

| Path | Purpose |
| --- | --- |
| `test/` | 90 Foundry tests for contracts, failures, security, and fuzz cases. |
| `test/mocks/MockUSDC.sol` | Six-decimal local USDC replacement. |
| `script/DeployLocal.s.sol` | Deploys and prepares the complete local Anvil environment. |
| `script/Deploy.s.sol` | Deploys the factory and initial project to Sepolia. |
| `script/setup-local.sh` | One-command local deployment and optional MetaMask admin funding. |
| `deployments/` | Public deployed contract addresses for local or testnet environments. |
| `docs/` | Phase-by-phase architecture, development, testing, and deployment documentation. |
| `lib/` | OpenZeppelin and forge-std Git submodules. |
| `frontend/public/nft/` | Local-development NFT images and metadata generated without Pinata. |
| `foundry.toml` | Solidity compiler, optimizer, remappings, RPC, Etherscan, and file permissions. |
| `.env.example` | Safe root environment-variable template. |
| `frontend/.env.example` | Safe frontend configuration template. |

## Test Suite

| Test file | Test functions | Coverage area |
| --- | ---: | --- |
| `test/KhalidToken.t.sol` | 14 | ERC-20 supply, ownership, minting, transfers, allowances, and fuzzing. |
| `test/KhalidNFT.t.sol` | 16 | NFT minting, token IDs, URIs, transfers, permissions, and fuzzing. |
| `test/TokenToNFT.t.sol` | 36 | USDC purchases, token inventory, NFT purchases, metadata, treasury, and reentrancy. |
| `test/NFTFactory.t.sol` | 24 | Project creation, ownership wiring, validation, registry, and isolation. |

Run all contract tests:

```bash
forge test
```

Run the frontend production build:

```bash
cd frontend
npm run build
```

## Useful Commands

| Command | Purpose |
| --- | --- |
| `forge build` | Compile all Solidity contracts. |
| `forge test` | Run the complete Foundry test suite. |
| `forge test -vvv` | Run tests with detailed traces. |
| `anvil` | Start the local EVM. |
| `bash script/setup-local.sh` | Deploy and prepare the local project. |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Create the production frontend bundle. |
| `npm run preview` | Preview the production bundle locally. |

## Environment Variables

### Root `.env`

Copy `.env.example` to `.env` for Sepolia deployment:

| Variable | Purpose |
| --- | --- |
| `SEPOLIA_RPC_URL` | Alchemy, Infura, or another Sepolia RPC endpoint. |
| `PRIVATE_KEY` | Optional development-wallet key; a Foundry keystore is safer. |
| `ETHERSCAN_API_KEY` | Contract verification on Etherscan. |
| `SEPOLIA_USDC_ADDRESS` | Verified Circle USDC address on Sepolia. |
| `PINATA_JWT` | Optional server-side IPFS upload credential. |

### `frontend/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_CHAIN_ID` | `31337` for Anvil or `11155111` for Sepolia. |
| `VITE_FACTORY_ADDRESS` | Deployed NFTFactory address. |
| `VITE_USDC_ADDRESS` | MockUSDC or Sepolia USDC address. |
| `VITE_SEPOLIA_RPC_URL` | Optional public read-only Sepolia RPC URL. |
| `PINATA_JWT` | Optional dev-server-only Pinata key; it is intentionally not prefixed with `VITE_`. |

Never commit `.env` or `frontend/.env`. Both are ignored by Git.

## Sepolia Deployment

1. Copy and fill the root environment template.
2. Import a development account into a Foundry keystore.
3. Dry-run the deployment.
4. Broadcast and verify only after reviewing the output.

```bash
cp .env.example .env
source .env

forge script script/Deploy.s.sol \
  --rpc-url sepolia \
  --account deployer \
  --sender <DEPLOYER_ADDRESS>

forge script script/Deploy.s.sol \
  --rpc-url sepolia \
  --account deployer \
  --sender <DEPLOYER_ADDRESS> \
  --broadcast \
  --verify
```

The deployment script writes public addresses to `deployments/sepolia.json`.

## Security Design

- OpenZeppelin contracts provide standard token and access-control behavior.
- Project administration uses `Ownable`.
- Token transfers use `SafeERC20`.
- Purchase functions use `ReentrancyGuard`.
- NFT metadata is selected from owner-approved inventory.
- NFT ownership is held by TokenToNFT, preventing a separate free-mint admin path.
- USDC and KHC decimal differences are handled explicitly.
- Failed token or NFT transactions revert atomically.
- Real secrets remain in ignored environment files and are never shipped to the browser.

## Deployment Status

- Local Anvil workflow: available.
- Frontend production build: verified.
- Sepolia deployment: not included yet; run the provided deployment process to create it.
- Vercel configuration: included in `frontend/vercel.json`.

## License

The project contracts use the MIT License. Third-party libraries retain their own licenses.
