// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// OpenZeppelin ERC20: standard fungible-token logic.
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
// OpenZeppelin Ownable (v5): single-owner access control; constructor needs initial owner.
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title KhalidToken (configurable ERC20)
 * @notice Project ERC20 token. Ab name/symbol/initialSupply constructor se aate hain, taake
 *         NFTFactory har project ke liye alag token bana sake (hardcode nahi).
 * @dev
 *  - 18 decimals (default — decimals() override nahi).
 *  - initialSupply RAW units me (exact minted amount). Factory whole-tokens ko ×10^18 karke bhejti.
 *  - Sirf owner (admin) `mint()` kar sakta hai; koi aam user nahi.
 *  - Original Khalid project default: "Khalid Token" / "KHC" / 1,000,000 × 10^18.
 */
contract KhalidToken is ERC20, Ownable {
    /**
     * @param initialOwner   Admin: initial supply + minting rights isay.
     * @param name_          Token ka naam (e.g. "Khalid Token").
     * @param symbol_        Token ka symbol (e.g. "KHC").
     * @param initialSupply_ RAW units me initial supply (e.g. 1_000_000 * 10^18). initialOwner ko mint.
     */
    constructor(
        address initialOwner,
        string memory name_,
        string memory symbol_,
        uint256 initialSupply_
    ) ERC20(name_, symbol_) Ownable(initialOwner) {
        _mint(initialOwner, initialSupply_);
    }

    /**
     * @notice Mint additional tokens. ADMIN ONLY.
     * @param to     Recipient.
     * @param amount Raw token units (1 token = 10^18).
     * @dev `onlyOwner` → non-owner call revert. Users kabhi mint nahi kar sakte.
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
