// Minimal ABIs matching our Foundry contracts (src/*.sol). Only the functions and
// events the frontend actually calls — hand-written to keep the bundle tiny.

export const FACTORY_ABI = [
  'function projectCount() view returns (uint256)',
  'function getProject(uint256 projectId) view returns (tuple(address creator, address token, address nft, address tokenToNFT))',
  'function getProjectsByCreator(address creator) view returns (uint256[])',
  'function createProject(tuple(string tokenName, string tokenSymbol, uint256 initialSupplyWholeTokens, string nftName, string nftSymbol, uint256 nftPriceTokens, uint256 khcPerUsdc, address usdc) p) returns (address token, address nft, address tokenToNFT)',
  'event ProjectCreated(uint256 indexed projectId, address indexed creator, address token, address nft, address tokenToNFT)',
]

export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function owner() view returns (address)',
]

export const NFT_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function owner() view returns (address)',
  'function totalMinted() view returns (uint256)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function balanceOf(address) view returns (uint256)',
]

export const TOKEN_TO_NFT_ABI = [
  'function owner() view returns (address)',
  'function khc() view returns (address)',
  'function nft() view returns (address)',
  'function usdc() view returns (address)',
  'function nftPrice() view returns (uint256)',
  'function nftPriceTokens() view returns (uint256)',
  'function khcPerUsdc() view returns (uint256)',
  'function quoteKHCForUSDC(uint256 usdcAmount) view returns (uint256)',
  'function availableMetadata() view returns (uint256)',
  'function totalMetadata() view returns (uint256)',
  'function purchasedCount() view returns (uint256)',
  'function khcInventory() view returns (uint256)',
  'function usdcCollected() view returns (uint256)',
  'function ownsNFTContract() view returns (bool)',
  'function buyNFT() returns (uint256)',
  'function buyTokensWithUSDC(uint256 usdcAmount) returns (uint256)',
  'function addMetadataURIs(string[] uris)',
  'function depositKHCInventory(uint256 amount)',
  'function setRate(uint256 newKhcPerUsdc)',
  'function withdrawTokens(address to, uint256 amount)',
  'function withdrawUSDC(address to, uint256 amount)',
  // custom errors so ethers can decode reverts into readable names
  'error InsufficientInventory(uint256 available, uint256 required)',
  'error NoMetadataAvailable()',
  'error ZeroAmount()',
  'error ZeroOutput()',
  'error InvalidRate()',
  'error InvalidPrice()',
  'error ZeroAddress()',
  'error EmptyBatch()',
]
