// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {KhalidToken} from "./KhalidToken.sol";
import {KhalidNFT} from "./KhalidNFT.sol";
import {TokenToNFT} from "./TokenToNFT.sol";

/**
 * @title NFTFactory
 * @notice Ek call me poora project deploy karti hai: ERC20 (KHC-jaisa) + ERC721 NFT + TokenToNFT,
 *         inhe aapas me connect karti hai, NFT ki ownership TokenToNFT ko deti hai, aur project ka
 *         on-chain registry rakhti hai. Har project independent (apna token, NFT, price, rate, admin).
 * @dev
 *  OWNERSHIP (ahem): Jab factory `new KhalidToken(...)` call karti hai, naye contract ke constructor me
 *  `msg.sender` = FACTORY hoti hai. Isliye hum har contract ko `initialOwner` EXPLICITLY pass karte hain:
 *   - ERC20 owner  = creator (jo `createProject` call karta, yani external wallet)
 *   - TokenToNFT owner = creator
 *   - NFT owner initially = factory (taake factory aage ownership transfer kar sake), phir TokenToNFT.
 *  Factory khud kisi project ki owner/admin nahi rehti.
 *
 *  INVENTORY: Factory KHC inventory AUTO-deposit nahi karti (poori supply creator ko milti, factory ke
 *  paas 0 KHC). Creator ko baad me `depositKHCInventory` + `addMetadataURIs` khud karne hote (dono onlyOwner,
 *  creator hi owner hai).
 */
contract NFTFactory {
    /// @notice createProject ke inputs (struct — stack-too-deep se bachne ke liye).
    struct ProjectParams {
        string tokenName; // e.g. "Khalid Token"
        string tokenSymbol; // e.g. "KHC"
        uint256 initialSupplyWholeTokens; // e.g. 1_000_000 (factory ×10^18 karti)
        string nftName; // e.g. "Khalid NFT Collection"
        string nftSymbol; // e.g. "KNFT"
        uint256 nftPriceTokens; // e.g. 5 (whole KHC per NFT)
        uint256 khcPerUsdc; // e.g. 10 (whole KHC per whole USDC)
        address usdc; // verified USDC address
    }

    /// @notice Registry entry.
    struct Project {
        address creator;
        address token;
        address nft;
        address tokenToNFT;
    }

    Project[] private _projects;
    mapping(address => uint256[]) private _projectsByCreator;

    event ProjectCreated(
        uint256 indexed projectId,
        address indexed creator,
        address token,
        address nft,
        address tokenToNFT
    );

    error ZeroUSDC();
    error ZeroSupply();
    error ZeroPrice();
    error ZeroRate();
    error EmptySymbol();

    /**
     * @notice Naya independent project deploy karo.
     * @param p Project parameters (upar struct dekho).
     * @return token      Deploy hua ERC20 ka address.
     * @return nft        Deploy hua ERC721 ka address.
     * @return tokenToNFT Deploy hua TokenToNFT ka address.
     */
    function createProject(ProjectParams calldata p)
        external
        returns (address token, address nft, address tokenToNFT)
    {
        // --- Validation (invalid params revert) ---
        if (p.usdc == address(0)) revert ZeroUSDC();
        if (p.initialSupplyWholeTokens == 0) revert ZeroSupply();
        if (p.nftPriceTokens == 0) revert ZeroPrice();
        if (p.khcPerUsdc == 0) revert ZeroRate();
        if (bytes(p.tokenSymbol).length == 0 || bytes(p.nftSymbol).length == 0) revert EmptySymbol();

        // msg.sender YAHAN = external wallet (jisne factory call ki) = project ka admin.
        address creator = msg.sender;

        // 1. ERC20 — owner = creator; poori supply creator ko (raw = whole × 10^18).
        KhalidToken tokenC = new KhalidToken(
            creator, p.tokenName, p.tokenSymbol, p.initialSupplyWholeTokens * 1e18
        );

        // 2. ERC721 — owner initially = FACTORY (taake factory next step me ownership transfer kar sake).
        KhalidNFT nftC = new KhalidNFT(address(this), p.nftName, p.nftSymbol);

        // 3. TokenToNFT — owner = creator; project-specific price + rate.
        TokenToNFT t2nC = new TokenToNFT(
            creator, address(tokenC), address(nftC), p.usdc, p.nftPriceTokens, p.khcPerUsdc
        );

        // 4. NFT ownership → TokenToNFT (factory transfer karti hai; ab factory kuch own nahi karti).
        nftC.transferOwnership(address(t2nC));

        token = address(tokenC);
        nft = address(nftC);
        tokenToNFT = address(t2nC);

        // 5. Registry me store.
        uint256 projectId = _projects.length;
        _projects.push(Project({creator: creator, token: token, nft: nft, tokenToNFT: tokenToNFT}));
        _projectsByCreator[creator].push(projectId);

        emit ProjectCreated(projectId, creator, token, nft, tokenToNFT);
    }

    // ------------------------------- Registry views -------------------------

    /// @notice Ab tak kitne projects bane.
    function projectCount() external view returns (uint256) {
        return _projects.length;
    }

    /// @notice Ek project ki detail (creator + 3 addresses).
    function getProject(uint256 projectId) external view returns (Project memory) {
        return _projects[projectId];
    }

    /// @notice Kisi creator ke saare project IDs.
    function getProjectsByCreator(address creator) external view returns (uint256[] memory) {
        return _projectsByCreator[creator];
    }
}
