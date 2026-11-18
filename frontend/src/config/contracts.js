// Public chain config. The target network is chosen by VITE_CHAIN_ID so the same
// frontend runs on local Anvil (31337) for development and Sepolia (11155111) later.
// Nothing secret here — all values are public on-chain data.

const NETWORKS = {
  31337: {
    name: 'Anvil',
    hex: '0x7a69',
    explorer: null, // local chain has no block explorer
    params: {
      chainId: '0x7a69',
      chainName: 'Anvil Local',
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: ['http://127.0.0.1:8545'],
      blockExplorerUrls: [],
    },
  },
  11155111: {
    name: 'Sepolia',
    hex: '0xaa36a7',
    explorer: 'https://sepolia.etherscan.io',
    params: {
      chainId: '0xaa36a7',
      chainName: 'Sepolia',
      nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: ['https://rpc.sepolia.org'],
      blockExplorerUrls: ['https://sepolia.etherscan.io'],
    },
  },
}

export const TARGET_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 31337)
const NET = NETWORKS[TARGET_CHAIN_ID] || NETWORKS[11155111]

export const TARGET_CHAIN_HEX = NET.hex
export const TARGET_CHAIN_NAME = NET.name
export const TARGET_CHAIN_PARAMS = NET.params
export const EXPLORER = NET.explorer // null on local

export const FACTORY_ADDRESS = (import.meta.env.VITE_FACTORY_ADDRESS || '').trim()
export const USDC_ADDRESS = (import.meta.env.VITE_USDC_ADDRESS || '').trim()
export const PUBLIC_RPC_URL = (import.meta.env.VITE_SEPOLIA_RPC_URL || NET.params.rpcUrls[0] || '').trim()

// Is the factory wired up yet? Drives honest "not configured" states instead of fake data.
export const IS_CONFIGURED = /^0x[a-fA-F0-9]{40}$/.test(FACTORY_ADDRESS)

// Explorer links are null-safe: on local (no explorer) components render plain text.
export const explorerAddress = (a) => (EXPLORER ? `${EXPLORER}/address/${a}` : null)
export const explorerTx = (h) => (EXPLORER ? `${EXPLORER}/tx/${h}` : null)

// Public IPFS gateway for NFT media/metadata (ipfs:// -> https). Pinata's path
// gateway serves content directly with CORS; ipfs.io/dweb.link are now
// service-worker-only and fail plain fetch/img loads.
export const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/'
export const ipfsToHttp = (uri) =>
  uri?.startsWith('ipfs://') ? `${IPFS_GATEWAY}${uri.slice('ipfs://'.length)}` : uri
