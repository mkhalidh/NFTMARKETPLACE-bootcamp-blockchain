// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title KhalidNFT (configurable ERC721)
 * @notice NFT collection. Ab name/symbol constructor se aate hain (per-project via factory).
 * @dev
 *  - ERC721URIStorage → per-token IPFS metadata URI.
 *  - Mint sirf `onlyOwner` (initially factory/admin; phir TokenToNFT).
 *  - tokenId auto-increment (1,2,3...) — duplicate nahi, no user input.
 *  - URI owner deta hai (user nahi) → approved artwork safe.
 */
contract KhalidNFT is ERC721URIStorage, Ownable {
    uint256 private _lastTokenId;

    event NFTMinted(address indexed to, uint256 indexed tokenId, string uri);

    /**
     * @param initialOwner NFT collection ka owner (factory temp, phir TokenToNFT).
     * @param name_        Collection ka naam (e.g. "Khalid NFT Collection").
     * @param symbol_      Collection ka symbol (e.g. "KNFT").
     */
    constructor(address initialOwner, string memory name_, string memory symbol_)
        ERC721(name_, symbol_)
        Ownable(initialOwner)
    {}

    /**
     * @notice Ek naya NFT mint karo. OWNER ONLY.
     * @param to  Recipient.
     * @param uri IPFS metadata URI.
     * @return tokenId Naye NFT ka unique ID (1 se shuru).
     */
    function safeMint(address to, string memory uri)
        external
        onlyOwner
        returns (uint256 tokenId)
    {
        tokenId = ++_lastTokenId;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        emit NFTMinted(to, tokenId, uri);
    }

    /// @notice Ab tak kitne NFT mint ho chuke (= last tokenId).
    function totalMinted() external view returns (uint256) {
        return _lastTokenId;
    }
}
