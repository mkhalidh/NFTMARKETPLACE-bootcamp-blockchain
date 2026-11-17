// Public chain config. Addresses come from VITE_* env (set after Sepolia deploy).
// Nothing secret here — these are all public on-chain values.

export const SEPOLIA_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 11155111)
export const SEPOLIA_CHAIN_HEX = '0x' + SEPOLIA_CHAIN_ID.toString(16)

export const FACTORY_ADDRESS = (import.meta.env.VITE_FACTORY_ADDRESS || '').trim()
export const USDC_ADDRESS = (import.meta.env.VITE_USDC_ADDRESS || '').trim()
export const PUBLIC_RPC_URL = (import.meta.env.VITE_SEPOLIA_RPC_URL || '').trim()

// Is the factory wired up yet? Drives honest "not configured" states instead of fake data.
export const IS_CONFIGURED = /^0x[a-fA-F0-9]{40}$/.test(FACTORY_ADDRESS)

export const SEPOLIA_PARAMS = {
  chainId: SEPOLIA_CHAIN_HEX,
  chainName: 'Sepolia',
  nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://rpc.sepolia.org'],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
}

export const EXPLORER = 'https://sepolia.etherscan.io'
export const explorerAddress = (a) => `${EXPLORER}/address/${a}`
export const explorerTx = (h) => `${EXPLORER}/tx/${h}`

// Public IPFS gateway for rendering NFT media/metadata (ipfs:// -> https).
export const ipfsToHttp = (uri) =>
  uri?.startsWith('ipfs://')
    ? `https://ipfs.io/ipfs/${uri.slice('ipfs://'.length)}`
    : uri
