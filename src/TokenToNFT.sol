// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// IERC20: standard ERC20 interface (KHC ko isi type se refer karte hain).
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
// IERC20Metadata: decimals() parhne ke liye (price ko sahi units me compute karne).
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
// SafeERC20: transfer/transferFrom ka SAFE wrapper — fail hone par revert, return-value
// quirks handle karta hai. Hamesha ERC20 moves ke liye use karo.
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
// ReentrancyGuard: `nonReentrant` modifier — ek function ko beech me dobara enter hone se rokta.
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
// Ownable: admin access control.
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
// Hamari NFT (safeMint + owner call karne ke liye).
import {KhalidNFT} from "./KhalidNFT.sol";

/**
 * @title TokenToNFT
 * @notice Users 5 KHC kharch karke 1 unique NFT khareedte hain. Ye contract KhalidNFT
 *         ka OWNER banta hai (Phase 5 me ownership transfer) aur valid payment par hi mint karta hai.
 * @dev
 *  - NFT ki metadata URIs admin pehle se register karta hai (approved artwork). Buyer URI
 *    nahi de sakta — har purchase agli available URI consume karti hai (Option B).
 *  - SafeERC20 + ReentrancyGuard + CEI pattern se secure.
 *  - Payment ya mint fail → poora transaction revert (atomic). Koi free-mint / admin bypass nahi.
 */
contract TokenToNFT is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------- Config ---------------------------------

    /// @notice Jo ERC20 hum accept karte hain (KHC). Immutable → user badal nahi sakta.
    IERC20 public immutable khc;
    /// @notice NFT collection jise ye contract mint karta hai.
    KhalidNFT public immutable nft;

    /// @notice NFT ki keemat whole tokens me (requirement: exactly 5).
    uint256 public constant NFT_PRICE_TOKENS = 5;
    /// @notice NFT ki keemat RAW units me (5 × 10^decimals). KHC decimals se compute — hardcode nahi.
    uint256 public immutable nftPrice;

    // ----------------------------- Inventory --------------------------------

    /// @dev Admin-approved metadata URIs (IPFS). Private — bahar se sirf views se dekho.
    string[] private _metadataURIs;
    /// @dev Agli URI ka index jo consume hogi. Consumed = _nextURIIndex.
    uint256 private _nextURIIndex;

    // ------------------------------- Events ---------------------------------

    event MetadataAdded(uint256 count, uint256 totalAvailable);
    event NFTPurchased(address indexed buyer, uint256 indexed tokenId, uint256 pricePaid, string uri);
    event TokensWithdrawn(address indexed to, uint256 amount);

    // ------------------------------- Errors ---------------------------------

    error ZeroAddress();
    error EmptyBatch();
    error NoMetadataAvailable();

    /**
     * @param initialOwner Admin — metadata register aur withdraw kar sakta hai.
     * @param khcToken      KhalidToken (KHC) ka address — sirf yehi accept hoga.
     * @param khalidNft     KhalidNFT ka address — isi ko ye contract own + mint karega.
     */
    constructor(address initialOwner, address khcToken, address khalidNft)
        Ownable(initialOwner)
    {
        if (khcToken == address(0) || khalidNft == address(0)) revert ZeroAddress();
        khc = IERC20(khcToken);
        nft = KhalidNFT(khalidNft);
        // 5 KHC ko raw units me badlo: KHC ke apne decimals use karke (galat units se bachne ke liye).
        nftPrice = NFT_PRICE_TOKENS * (10 ** IERC20Metadata(khcToken).decimals());
    }

    // ----------------------------- Admin: inventory -------------------------

    /**
     * @notice Admin approved metadata URIs register kare (batch me). OWNER ONLY.
     * @param uris IPFS metadata URIs ki list (e.g. ["ipfs://...","ipfs://..."]).
     * @dev Ye URIs hi aage purchases me consume hongi — buyer koi URI nahi de sakta.
     */
    function addMetadataURIs(string[] calldata uris) external onlyOwner {
        uint256 len = uris.length;
        if (len == 0) revert EmptyBatch();
        for (uint256 i = 0; i < len; i++) {
            _metadataURIs.push(uris[i]);
        }
        emit MetadataAdded(len, availableMetadata());
    }

    // ------------------------------- Purchase -------------------------------

    /**
     * @notice 5 KHC deke 1 NFT khareedo. Caller (msg.sender) ko NFT milta hai.
     * @return tokenId Mint hue NFT ka ID.
     * @dev Flow (Checks-Effects-Interactions + nonReentrant):
     *   1. Check: koi approved metadata URI bachi hai?
     *   2. Effect: agli URI pick karo, cursor aage barhao.
     *   3. Interaction: msg.sender se exactly 5 KHC is contract me le aao (SafeERC20).
     *   4. Interaction: NFT mint karke msg.sender ko do.
     *  Agar koi bhi step fail (allowance/balance kam, ya mint fail) → poora tx revert.
     *  Buyer ko pehle KHC `approve(address(this), 5 KHC)` karna hoga.
     */
    function buyNFT() external nonReentrant returns (uint256 tokenId) {
        // 1. Checks
        if (_nextURIIndex >= _metadataURIs.length) revert NoMetadataAvailable();

        // 2. Effects (external calls se PEHLE state update — reentrancy safety)
        string memory uri = _metadataURIs[_nextURIIndex];
        _nextURIIndex++;

        // 3. Interaction: payment — exactly 5 KHC msg.sender se is contract me.
        //    safeTransferFrom fail (allowance/balance kam) → revert (aur upar wale effects bhi).
        khc.safeTransferFrom(msg.sender, address(this), nftPrice);

        // 4. Interaction: mint 1 NFT seedha buyer ko. Agar ye contract NFT ka owner nahi,
        //    to safeMint revert → poora tx revert (payment wapis).
        tokenId = nft.safeMint(msg.sender, uri);

        emit NFTPurchased(msg.sender, tokenId, nftPrice, uri);
    }

    // ------------------------------- Admin: treasury ------------------------

    /**
     * @notice Collected KHC withdraw karo (treasury). OWNER ONLY.
     * @param to     Kahan bhejna hai.
     * @param amount Kitna KHC (raw units).
     */
    function withdrawTokens(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        khc.safeTransfer(to, amount);
        emit TokensWithdrawn(to, amount);
    }

    // ------------------------------- Views ----------------------------------

    /// @notice Kitni approved metadata URIs abhi bhi available (unconsumed) hain.
    function availableMetadata() public view returns (uint256) {
        return _metadataURIs.length - _nextURIIndex;
    }

    /// @notice Total registered URIs (consumed + available).
    function totalMetadata() external view returns (uint256) {
        return _metadataURIs.length;
    }

    /// @notice Ab tak kitni purchases ho chukin (consumed URIs).
    function purchasedCount() external view returns (uint256) {
        return _nextURIIndex;
    }

    /// @notice Ye contract KhalidNFT ka owner hai ya nahi (deploy/ownership-transfer verify).
    function ownsNFTContract() external view returns (bool) {
        return nft.owner() == address(this);
    }
}
