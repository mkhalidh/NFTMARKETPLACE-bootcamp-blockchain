// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// Base ERC721: NFT standard — har token UNIQUE (ownerOf(tokenId)), balance ke bajaye.
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
// ERC721URIStorage extension: har token ki ALAG metadata URI store karne deta hai
// (_setTokenURI + tokenURI). IPFS metadata per-token assign karne ke liye.
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
// Ownable (v5): single-owner access control. mint sirf owner kar sakta hai.
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title KhalidNFT
 * @notice Project ki NFT collection. Har NFT ka ek unique tokenId aur apni IPFS
 *         metadata URI hoti hai.
 * @dev
 *  - ERC721URIStorage se per-token metadata URI milti hai.
 *  - Mint sirf `onlyOwner` — initially admin, aur Phase 3 me ownership `TokenToNFT`
 *    ko transfer ho jayegi (uske baad sirf TokenToNFT valid payment par mint karega).
 *  - tokenId auto-increment (1, 2, 3...) — duplicate kabhi nahi, no user input.
 *  - URI owner deta hai (user nahi) → approved artwork distribute karne ke liye safe.
 */
contract KhalidNFT is ERC721URIStorage, Ownable {
    /// @dev Last minted tokenId. Pre-increment (++) se pehla token = 1 banta hai.
    ///      Isse `totalMinted()` = ab tak kitne NFT bane.
    uint256 private _lastTokenId;

    /// @notice Jab bhi naya NFT bane, ye event emit hota hai (frontend/indexing ke liye).
    event NFTMinted(address indexed to, uint256 indexed tokenId, string uri);

    /**
     * @param initialOwner NFT collection ka owner (deploy par admin; Phase 3 me TokenToNFT).
     * `ERC721("Khalid NFT", "KNFT")` naam & symbol set karta hai.
     * `Ownable(initialOwner)` owner set karta hai (OZ v5 requirement).
     */
    constructor(address initialOwner)
        ERC721("Khalid NFT", "KNFT")
        Ownable(initialOwner)
    {}

    /**
     * @notice Ek naya NFT mint karo. OWNER ONLY.
     * @param to  NFT kis address ko milega.
     * @param uri Is NFT ki IPFS metadata URI (e.g. "ipfs://<CID>" — JSON metadata).
     * @return tokenId Naye NFT ka unique ID (1 se shuru, har baar +1).
     * @dev
     *  - `onlyOwner`: non-owner call revert (OwnableUnauthorizedAccount).
     *  - `_safeMint`: `to` zero-address ho to revert; agar `to` contract hai to check
     *    karta hai ke woh NFT receive kar sakta hai (ERC721Receiver).
     *  - `_setTokenURI`: is tokenId ke liye metadata URI save karta hai.
     *  - Phase 3 me TokenToNFT isko call karega aur return tokenId use karega.
     */
    function safeMint(address to, string memory uri)
        external
        onlyOwner
        returns (uint256 tokenId)
    {
        tokenId = ++_lastTokenId; // pehla mint → 1, phir 2, 3...
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        emit NFTMinted(to, tokenId, uri);
    }

    /// @notice Ab tak kitne NFT mint ho chuke (aur sabse last tokenId bhi yehi hai).
    function totalMinted() external view returns (uint256) {
        return _lastTokenId;
    }
}
