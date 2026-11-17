// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// forge-std Test: base contract giving us assertions (assertEq), cheatcodes (vm.*),
// and console logging. Every Foundry test contract inherits from it.
import {Test} from "forge-std/Test.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
// We import OZ's error selectors so we can assert on EXACT custom-error reverts
// (OZ v5 uses custom errors, not revert strings).
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";

contract KhalidTokenTest is Test {
    KhalidToken internal token;

    // Named test actors (vm.addr makes deterministic addresses from a number).
    address internal admin = makeAddr("admin"); // Account 1 — Khalid (owner)
    address internal ali = makeAddr("ali"); // Account 2 — buyer
    address internal ahmed = makeAddr("ahmed"); // Account 3 — buyer

    uint256 internal constant ONE = 1e18; // 1 KHC in raw units

    // setUp() runs before EVERY test. Fresh contract each time (clean state).
    function setUp() public {
        token = new KhalidToken(admin, "Khalid Token", "KHC", 1_000_000 ether);
    }

    // ---------------------------------------------------------------------
    // Metadata & initial state
    // ---------------------------------------------------------------------

    function test_NameSymbolDecimals() public view {
        assertEq(token.name(), "Khalid Token");
        assertEq(token.symbol(), "KHC");
        assertEq(token.decimals(), 18);
    }

    function test_InitialSupplyMintedToAdmin() public view {
        assertEq(token.totalSupply(), 1_000_000 * ONE);
        assertEq(token.balanceOf(admin), 1_000_000 * ONE);
    }

    function test_OwnerIsAdmin() public view {
        assertEq(token.owner(), admin);
    }

    // ---------------------------------------------------------------------
    // Minting — owner allowed, everyone else rejected
    // ---------------------------------------------------------------------

    function test_OwnerCanMint() public {
        vm.prank(admin); // next call's msg.sender = admin
        token.mint(ali, 500 * ONE);

        assertEq(token.balanceOf(ali), 500 * ONE);
        assertEq(token.totalSupply(), (1_000_000 + 500) * ONE);
    }

    function test_NonOwnerCannotMint() public {
        // Ali is not the owner → must revert with OwnableUnauthorizedAccount(ali).
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ali)
        );
        token.mint(ali, 1_000_000 * ONE);
    }

    function test_MintToZeroAddressReverts() public {
        vm.prank(admin);
        vm.expectRevert(
            abi.encodeWithSelector(IERC20Errors.ERC20InvalidReceiver.selector, address(0))
        );
        token.mint(address(0), ONE);
    }

    // ---------------------------------------------------------------------
    // Transfers
    // ---------------------------------------------------------------------

    function test_Transfer() public {
        vm.prank(admin);
        token.transfer(ali, 100 * ONE);

        assertEq(token.balanceOf(ali), 100 * ONE);
        assertEq(token.balanceOf(admin), (1_000_000 - 100) * ONE);
    }

    function test_TransferInsufficientBalanceReverts() public {
        // Ali has 0 KHC; sending 1 KHC must revert with ERC20InsufficientBalance.
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientBalance.selector, ali, 0, ONE
            )
        );
        token.transfer(ahmed, ONE);
    }

    // ---------------------------------------------------------------------
    // Approvals & allowance
    // ---------------------------------------------------------------------

    function test_Approve() public {
        vm.prank(admin);
        token.approve(ali, 50 * ONE);

        assertEq(token.allowance(admin, ali), 50 * ONE);
    }

    function test_TransferFromWithAllowance() public {
        // Admin approves Ali to spend 50 KHC, then Ali moves 30 KHC admin→ahmed.
        vm.prank(admin);
        token.approve(ali, 50 * ONE);

        vm.prank(ali);
        token.transferFrom(admin, ahmed, 30 * ONE);

        assertEq(token.balanceOf(ahmed), 30 * ONE);
        assertEq(token.allowance(admin, ali), 20 * ONE); // 50 - 30
        assertEq(token.balanceOf(admin), (1_000_000 - 30) * ONE);
    }

    function test_TransferFromInsufficientAllowanceReverts() public {
        // Admin approves only 10 KHC; Ali tries to pull 20 KHC → revert.
        vm.prank(admin);
        token.approve(ali, 10 * ONE);

        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, ali, 10 * ONE, 20 * ONE
            )
        );
        token.transferFrom(admin, ahmed, 20 * ONE);
    }

    // ---------------------------------------------------------------------
    // Security: a user cannot approve/spend SOMEONE ELSE's tokens
    // ---------------------------------------------------------------------

    function test_UserCannotSpendOthersTokensWithoutAllowance() public {
        // Ahmed has no allowance from admin → cannot pull admin's tokens.
        vm.prank(ahmed);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, ahmed, 0, ONE
            )
        );
        token.transferFrom(admin, ahmed, ONE);
    }

    // ---------------------------------------------------------------------
    // Ownership transfer (used in Phase 3/5 for the NFT contract pattern)
    // ---------------------------------------------------------------------

    function test_OwnershipCanBeTransferred() public {
        vm.prank(admin);
        token.transferOwnership(ali);

        assertEq(token.owner(), ali);

        // Old owner (admin) can no longer mint.
        vm.prank(admin);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, admin)
        );
        token.mint(admin, ONE);

        // New owner (ali) can mint.
        vm.prank(ali);
        token.mint(ali, ONE);
        assertEq(token.balanceOf(ali), ONE);
    }

    // ---------------------------------------------------------------------
    // Fuzz test: minting any amount to any valid address keeps supply correct
    // ---------------------------------------------------------------------

    function testFuzz_OwnerMint(address to, uint96 amount) public {
        vm.assume(to != address(0));
        uint256 beforeSupply = token.totalSupply();

        vm.prank(admin);
        token.mint(to, amount);

        assertEq(token.totalSupply(), beforeSupply + amount);
    }
}
