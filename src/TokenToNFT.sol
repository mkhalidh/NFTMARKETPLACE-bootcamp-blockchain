// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// IERC20: standard ERC20 interface (KHC aur USDC dono isi type se).
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
// IERC20Metadata: decimals() parhne ke liye (price + USDC conversion sahi units me).
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
// SafeERC20: transfer/transferFrom ka SAFE wrapper — fail par revert.
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
// ReentrancyGuard: `nonReentrant` — reentrancy block.
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
// Ownable: admin access control.
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
// Hamari NFT (safeMint + owner).
import {KhalidNFT} from "./KhalidNFT.sol";

/**
 * @title TokenToNFT
 * @notice Do ALAG workflows:
 *   (A) `buyTokensWithUSDC(usdcAmount)` — user USDC deke KHC khareedta hai (rate: 1 USDC = 10 KHC default).
 *   (B) `buyNFT()` — user 5 KHC deke 1 unique NFT khareedta hai (admin-approved metadata).
 * @dev Ye contract KhalidNFT ka OWNER banta hai (Phase 5 me ownership transfer). SafeERC20 +
 *      ReentrancyGuard + CEI. USDC (6 decimals) aur KHC (18 decimals) ki units alag — carefully handle.
 */
contract TokenToNFT is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------- Config ---------------------------------

    /// @notice Hamari project ERC20 (KHC). Immutable → user badal nahi sakta.
    IERC20 public immutable khc;
    /// @notice USDC token (Sepolia par Circle ka verified address; test me MockUSDC). Immutable.
    IERC20 public immutable usdc;
    /// @notice NFT collection jise ye contract mint karta hai.
    KhalidNFT public immutable nft;

    /// @notice NFT ki keemat WHOLE tokens me (per-project configurable; Khalid default = 5).
    uint256 public immutable nftPriceTokens;
    /// @notice NFT price RAW units me (5 × 10^khcDecimals).
    uint256 public immutable nftPrice;

    /// @notice Kitne WHOLE KHC per WHOLE USDC (per-project configurable; Khalid default = 10). Owner `setRate`.
    uint256 public khcPerUsdc;

    /// @dev 10^usdcDecimals (e.g. 10^6) aur 10^khcDecimals (e.g. 10^18) — conversion ke liye.
    uint256 private immutable _usdcScale;
    uint256 private immutable _khcScale;

    // ----------------------------- NFT inventory ----------------------------

    string[] private _metadataURIs;
    uint256 private _nextURIIndex;

    // ------------------------------- Events ---------------------------------

    event MetadataAdded(uint256 count, uint256 totalAvailable);
    event NFTPurchased(address indexed buyer, uint256 indexed tokenId, uint256 pricePaid, string uri);
    event TokensPurchased(address indexed buyer, uint256 usdcPaid, uint256 khcReceived, uint256 rate);
    event InventoryDeposited(address indexed from, uint256 khcAmount);
    event RateUpdated(uint256 oldRate, uint256 newRate);
    event TokensWithdrawn(address indexed to, uint256 amount);
    event USDCWithdrawn(address indexed to, uint256 amount);

    // ------------------------------- Errors ---------------------------------

    error ZeroAddress();
    error EmptyBatch();
    error NoMetadataAvailable();
    error ZeroAmount();
    error ZeroOutput();
    error InsufficientInventory(uint256 available, uint256 required);
    error InvalidRate();
    error InvalidPrice();

    /**
     * @param initialOwner    Admin (project creator).
     * @param khcToken        KhalidToken (KHC) — NFT payment + jo KHC bikti hai.
     * @param khalidNft       KhalidNFT — jise ye contract own + mint karega.
     * @param usdcToken       USDC — jisse user KHC khareedta hai (verified Sepolia address).
     * @param nftPriceTokens_ NFT ki keemat WHOLE tokens me (e.g. 5). > 0.
     * @param initialRate_    USDC→KHC rate (whole KHC per whole USDC, e.g. 10). > 0.
     */
    constructor(
        address initialOwner,
        address khcToken,
        address khalidNft,
        address usdcToken,
        uint256 nftPriceTokens_,
        uint256 initialRate_
    ) Ownable(initialOwner) {
        if (khcToken == address(0) || khalidNft == address(0) || usdcToken == address(0)) {
            revert ZeroAddress();
        }
        if (nftPriceTokens_ == 0) revert InvalidPrice();
        if (initialRate_ == 0) revert InvalidRate();

        khc = IERC20(khcToken);
        nft = KhalidNFT(khalidNft);
        usdc = IERC20(usdcToken);

        uint256 khcDec = IERC20Metadata(khcToken).decimals();
        uint256 usdcDec = IERC20Metadata(usdcToken).decimals();
        _khcScale = 10 ** khcDec;
        _usdcScale = 10 ** usdcDec;

        nftPriceTokens = nftPriceTokens_;
        nftPrice = nftPriceTokens_ * _khcScale; // e.g. 5 * 10^18
        khcPerUsdc = initialRate_; // e.g. 10
    }

    // =========================================================================
    //  WORKFLOW A — USDC se KHC khareedna
    // =========================================================================

    /**
     * @notice Diye gaye USDC ke badle kitni KHC milegi (raw units). Pure math, koi state change nahi.
     * @param usdcAmount USDC raw units (6 decimals). Example: 1 USDC = 1_000_000.
     * @return khcOut    KHC raw units (18 decimals).
     * @dev Formula: khcOut = usdcAmount × rate × 10^khcDec / 10^usdcDec.
     *      Example (rate=10): 1_000_000 × 10 × 10^18 / 10^6 = 10 × 10^18 = 10 KHC. ✅
     */
    function quoteKHCForUSDC(uint256 usdcAmount) public view returns (uint256 khcOut) {
        khcOut = (usdcAmount * khcPerUsdc * _khcScale) / _usdcScale;
    }

    /**
     * @notice USDC deke KHC khareedo. (Workflow A — NFT se alag.)
     * @param usdcAmount Kitna USDC (raw, 6 decimals).
     * @return khcOut    Kitni KHC mili (raw, 18 decimals).
     * @dev Pre-condition: buyer ne `usdc.approve(address(this), usdcAmount)` kiya ho, aur
     *      contract me kaafi KHC inventory ho. CEI + nonReentrant.
     */
    function buyTokensWithUSDC(uint256 usdcAmount) external nonReentrant returns (uint256 khcOut) {
        // Checks
        if (usdcAmount == 0) revert ZeroAmount();
        khcOut = quoteKHCForUSDC(usdcAmount);
        if (khcOut == 0) revert ZeroOutput(); // bohat choti value rounding se 0 na ho jaye
        uint256 inventory = khc.balanceOf(address(this));
        if (inventory < khcOut) revert InsufficientInventory(inventory, khcOut);

        // Interactions: pehle USDC andar lo, phir KHC bahar do.
        usdc.safeTransferFrom(msg.sender, address(this), usdcAmount);
        khc.safeTransfer(msg.sender, khcOut);

        emit TokensPurchased(msg.sender, usdcAmount, khcOut, khcPerUsdc);
    }

    // =========================================================================
    //  WORKFLOW B — 5 KHC se NFT khareedna  (Phase 3 — unchanged)
    // =========================================================================

    function addMetadataURIs(string[] calldata uris) external onlyOwner {
        uint256 len = uris.length;
        if (len == 0) revert EmptyBatch();
        for (uint256 i = 0; i < len; i++) {
            _metadataURIs.push(uris[i]);
        }
        emit MetadataAdded(len, availableMetadata());
    }

    /**
     * @notice 5 KHC deke 1 NFT khareedo. Caller (msg.sender) ko NFT milta hai.
     * @return tokenId Mint hue NFT ka ID.
     * @dev CEI + nonReentrant. Payment/mint fail → poora tx revert. Buyer URI nahi de sakta.
     */
    function buyNFT() external nonReentrant returns (uint256 tokenId) {
        if (_nextURIIndex >= _metadataURIs.length) revert NoMetadataAvailable();

        string memory uri = _metadataURIs[_nextURIIndex];
        _nextURIIndex++;

        khc.safeTransferFrom(msg.sender, address(this), nftPrice);
        tokenId = nft.safeMint(msg.sender, uri);

        emit NFTPurchased(msg.sender, tokenId, nftPrice, uri);
    }

    // =========================================================================
    //  ADMIN — inventory, rate, treasury
    // =========================================================================

    /**
     * @notice Admin KHC inventory contract me supply kare (USDC buyers ko dene ke liye). OWNER ONLY.
     * @param amount KHC raw units. Pre: admin ne `khc.approve(address(this), amount)` kiya ho.
     */
    function depositKHCInventory(uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        khc.safeTransferFrom(msg.sender, address(this), amount);
        emit InventoryDeposited(msg.sender, amount);
    }

    /**
     * @notice USDC→KHC rate badlo (whole KHC per whole USDC). OWNER ONLY.
     * @param newKhcPerUsdc Naya rate (> 0).
     */
    function setRate(uint256 newKhcPerUsdc) external onlyOwner {
        if (newKhcPerUsdc == 0) revert InvalidRate();
        uint256 old = khcPerUsdc;
        khcPerUsdc = newKhcPerUsdc;
        emit RateUpdated(old, newKhcPerUsdc);
    }

    /// @notice Collected/inventory KHC withdraw. OWNER ONLY.
    function withdrawTokens(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        khc.safeTransfer(to, amount);
        emit TokensWithdrawn(to, amount);
    }

    /// @notice Collected USDC (treasury) withdraw. OWNER ONLY.
    function withdrawUSDC(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        usdc.safeTransfer(to, amount);
        emit USDCWithdrawn(to, amount);
    }

    // ------------------------------- Views ----------------------------------

    /// @notice Contract me abhi kitni KHC inventory hai (USDC sale ke liye available).
    function khcInventory() external view returns (uint256) {
        return khc.balanceOf(address(this));
    }

    /// @notice Contract me abhi kitna USDC jama hai (treasury).
    function usdcCollected() external view returns (uint256) {
        return usdc.balanceOf(address(this));
    }

    function availableMetadata() public view returns (uint256) {
        return _metadataURIs.length - _nextURIIndex;
    }

    function totalMetadata() external view returns (uint256) {
        return _metadataURIs.length;
    }

    function purchasedCount() external view returns (uint256) {
        return _nextURIIndex;
    }

    /// @notice Ye contract KhalidNFT ka owner hai? (ownership-transfer verify)
    function ownsNFTContract() external view returns (bool) {
        return nft.owner() == address(this);
    }
}
