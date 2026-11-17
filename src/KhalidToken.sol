// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// OpenZeppelin ERC20: standard fungible-token logic (balanceOf, transfer, approve,
// allowance, transferFrom, Transfer/Approval events). Audited & battle-tested.
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
// OpenZeppelin Ownable (v5): single-owner access control. Gives us `owner()`,
// `onlyOwner` modifier, and `transferOwnership()`. In v5 the constructor REQUIRES
// an initial owner address.
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title KhalidToken (KHC)
 * @notice Project ERC20 token. Users spend 5 KHC to buy 1 NFT (via TokenToNFT).
 * @dev
 *  - 18 decimals (ERC20 default — we do NOT override decimals()).
 *  - Initial supply (1,000,000 KHC) minted to the admin at deploy.
 *  - Only the admin (owner) can mint more KHC — enforced by `onlyOwner`.
 *  - Everything else (transfer/approve/transferFrom) is standard and open to all
 *    holders for THEIR OWN tokens — no user can mint, and no user can approve
 *    someone else's balance.
 */
contract KhalidToken is ERC20, Ownable {
    /// @notice Initial supply minted to the admin at deployment.
    /// @dev 1,000,000 whole tokens. Because decimals = 18, the raw on-chain amount
    ///      is 1_000_000 * 10**18. `10 ** decimals()` keeps it correct even if
    ///      decimals ever changed.
    uint256 public constant INITIAL_SUPPLY = 1_000_000 * 10 ** 18;

    /**
     * @param initialOwner The admin wallet: receives the initial supply AND becomes
     *                     the owner (the only address allowed to mint later).
     *
     * `ERC20("Khalid Token", "KHC")` sets the token name & symbol.
     * `Ownable(initialOwner)` sets the owner (OZ v5 requires this argument).
     * `_mint(...)` is OZ's internal function that creates tokens and credits them.
     */
    constructor(address initialOwner)
        ERC20("Khalid Token", "KHC")
        Ownable(initialOwner)
    {
        _mint(initialOwner, INITIAL_SUPPLY);
    }

    /**
     * @notice Mint additional KHC. ADMIN ONLY.
     * @param to     Recipient of the newly minted tokens.
     * @param amount Raw token units to mint (remember: 1 KHC = 1e18 units).
     * @dev `onlyOwner` makes any non-owner call revert with
     *      `OwnableUnauthorizedAccount`. `_mint` reverts if `to` is the zero address.
     *      This is the ONLY way new supply is created — users can never mint.
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
