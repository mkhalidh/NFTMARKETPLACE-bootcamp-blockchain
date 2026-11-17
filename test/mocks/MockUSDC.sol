// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @notice TEST-ONLY. Real USDC (Sepolia) jaisa — 6 decimals. Sirf local Foundry tests me
 *         use hota hai; real deploy par Circle ka verified USDC address use hoga.
 * @dev `decimals()` override karke 6 kiya (default 18 nahi). `mint` sirf testing ke liye open.
 */
contract MockUSDC is ERC20 {
    constructor() ERC20("USD Coin", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6; // USDC = 6 decimals (NEVER assume 18)
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
