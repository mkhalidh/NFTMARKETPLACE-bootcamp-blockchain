// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
import {KhalidNFT} from "../src/KhalidNFT.sol";
import {TokenToNFT} from "../src/TokenToNFT.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";

// -----------------------------------------------------------------------------
// Malicious contract: buyNFT() ke beech (onERC721Received callback par) dobara
// buyNFT() call karke reentrancy attack try karta hai. nonReentrant isay rokega.
// -----------------------------------------------------------------------------
contract ReentrantBuyer is IERC721Receiver {
    TokenToNFT public t2n;
    IERC20 public khc;

    constructor(TokenToNFT _t2n, IERC20 _khc) {
        t2n = _t2n;
        khc = _khc;
    }

    function attack() external {
        khc.approve(address(t2n), type(uint256).max);
        t2n.buyNFT(); // mint ke waqt onERC721Received re-enter karega
    }

    function onERC721Received(address, address, uint256, bytes calldata)
        external
        returns (bytes4)
    {
        t2n.buyNFT(); // <-- re-entry attempt; nonReentrant se revert hoga
        return IERC721Receiver.onERC721Received.selector;
    }
}

contract TokenToNFTTest is Test {
    KhalidToken internal khc;
    KhalidNFT internal nft;
    TokenToNFT internal t2n;

    address internal admin = makeAddr("admin"); // Account 1
    address internal ali = makeAddr("ali"); // Account 2
    address internal ahmed = makeAddr("ahmed"); // Account 3

    uint256 internal constant ONE = 1e18;
    uint256 internal constant PRICE = 5e18; // 5 KHC (18 decimals)

    string internal constant URI_1 =
        "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";
    string internal constant URI_2 =
        "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy";

    function setUp() public {
        // 1. Deploy teenon contracts (admin owner).
        khc = new KhalidToken(admin);
        nft = new KhalidNFT(admin);
        t2n = new TokenToNFT(admin, address(khc), address(nft));

        vm.startPrank(admin);
        // 2. NFT ownership TokenToNFT ko transfer (Phase 5 ka key step — yahan test ke liye).
        nft.transferOwnership(address(t2n));
        // 3. Approved metadata register.
        string[] memory uris = new string[](2);
        uris[0] = URI_1;
        uris[1] = URI_2;
        t2n.addMetadataURIs(uris);
        // 4. Buyers ko KHC do.
        khc.transfer(ali, 100 * ONE);
        khc.transfer(ahmed, 100 * ONE);
        vm.stopPrank();
    }

    // Helper: user t2n ko `amount` approve kare.
    function _approve(address user, uint256 amount) internal {
        vm.prank(user);
        khc.approve(address(t2n), amount);
    }

    // ---------------------------------------------------------------------
    // Config & ownership
    // ---------------------------------------------------------------------

    function test_Constructor_SetsConfig() public view {
        assertEq(address(t2n.khc()), address(khc));
        assertEq(address(t2n.nft()), address(nft));
        assertEq(t2n.NFT_PRICE_TOKENS(), 5);
        assertEq(t2n.nftPrice(), PRICE); // 5 × 10^18
    }

    function test_ConstructorRejectsZeroAddress() public {
        vm.expectRevert(TokenToNFT.ZeroAddress.selector);
        new TokenToNFT(admin, address(0), address(nft));
    }

    function test_OwnsNFTContract_AfterTransfer() public view {
        assertTrue(t2n.ownsNFTContract());
        assertEq(nft.owner(), address(t2n));
    }

    // ---------------------------------------------------------------------
    // Metadata inventory (admin only)
    // ---------------------------------------------------------------------

    function test_Metadata_Counts() public view {
        assertEq(t2n.totalMetadata(), 2);
        assertEq(t2n.availableMetadata(), 2);
        assertEq(t2n.purchasedCount(), 0);
    }

    function test_NonOwnerCannotAddMetadata() public {
        string[] memory uris = new string[](1);
        uris[0] = URI_1;
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ali)
        );
        t2n.addMetadataURIs(uris);
    }

    function test_AddEmptyBatchReverts() public {
        string[] memory empty = new string[](0);
        vm.prank(admin);
        vm.expectRevert(TokenToNFT.EmptyBatch.selector);
        t2n.addMetadataURIs(empty);
    }

    // ---------------------------------------------------------------------
    // buyNFT — happy path
    // ---------------------------------------------------------------------

    function test_BuyNFT_Success() public {
        _approve(ali, PRICE);
        vm.prank(ali);
        uint256 id = t2n.buyNFT();

        assertEq(id, 1);
        assertEq(nft.ownerOf(1), ali); // recipient = msg.sender
        assertEq(nft.balanceOf(ali), 1);
        assertEq(nft.tokenURI(1), URI_1); // pehli approved URI consume hui
        assertEq(t2n.purchasedCount(), 1);
        assertEq(t2n.availableMetadata(), 1);
    }

    function test_BuyNFT_DeductsExactly5KHC() public {
        uint256 aliBefore = khc.balanceOf(ali);

        _approve(ali, PRICE);
        vm.prank(ali);
        t2n.buyNFT();

        assertEq(khc.balanceOf(ali), aliBefore - PRICE); // exactly 5 KHC gaye
        assertEq(khc.balanceOf(address(t2n)), PRICE); // contract treasury me 5 KHC
    }

    function test_BuyNFT_RepeatPurchasesUniqueIdsAndOrderedURIs() public {
        _approve(ali, PRICE);
        vm.prank(ali);
        uint256 id1 = t2n.buyNFT();

        _approve(ahmed, PRICE);
        vm.prank(ahmed);
        uint256 id2 = t2n.buyNFT();

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(nft.tokenURI(1), URI_1);
        assertEq(nft.tokenURI(2), URI_2); // FIFO order me consume
        assertEq(t2n.availableMetadata(), 0);
    }

    // ---------------------------------------------------------------------
    // buyNFT — failure / security (sab atomic revert)
    // ---------------------------------------------------------------------

    function test_BuyNFT_ZeroAllowanceReverts() public {
        // Ali ke paas balance hai par allowance 0.
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, address(t2n), 0, PRICE
            )
        );
        t2n.buyNFT();
    }

    function test_BuyNFT_InsufficientBalanceReverts() public {
        address poor = makeAddr("poor");
        vm.prank(admin);
        khc.transfer(poor, 3 * ONE); // sirf 3 KHC

        _approve(poor, PRICE); // allowance ok, par balance kam
        vm.prank(poor);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientBalance.selector, poor, 3 * ONE, PRICE
            )
        );
        t2n.buyNFT();

        assertEq(nft.balanceOf(poor), 0); // koi NFT nahi mila
    }

    function test_BuyNFT_ExhaustedInventoryReverts_AndNoPaymentTaken() public {
        // Dono URIs consume kar do.
        _approve(ali, PRICE);
        vm.prank(ali);
        t2n.buyNFT();
        _approve(ahmed, PRICE);
        vm.prank(ahmed);
        t2n.buyNFT();

        // Teesri purchase — inventory khatam.
        address late = makeAddr("late");
        vm.prank(admin);
        khc.transfer(late, 100 * ONE);
        uint256 lateBefore = khc.balanceOf(late);
        _approve(late, PRICE);

        vm.prank(late);
        vm.expectRevert(TokenToNFT.NoMetadataAvailable.selector);
        t2n.buyNFT();

        assertEq(khc.balanceOf(late), lateBefore); // payment nahi gaya (atomic)
        assertEq(nft.balanceOf(late), 0);
    }

    function test_BuyNFT_RevertsIfContractNotNFTOwner_AndPaymentRolledBack() public {
        // Ek naya TokenToNFT jo NFT ka owner NAHI hai.
        TokenToNFT t2nBad = new TokenToNFT(admin, address(khc), address(nft));
        vm.startPrank(admin);
        string[] memory uris = new string[](1);
        uris[0] = URI_1;
        t2nBad.addMetadataURIs(uris);
        vm.stopPrank();

        vm.prank(ali);
        khc.approve(address(t2nBad), PRICE);

        uint256 aliBefore = khc.balanceOf(ali);
        // safeMint fail (t2nBad owner nahi) → poora tx revert, payment wapis.
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(
                Ownable.OwnableUnauthorizedAccount.selector, address(t2nBad)
            )
        );
        t2nBad.buyNFT();

        assertEq(khc.balanceOf(ali), aliBefore); // ek bhi KHC nahi gaya
    }

    function test_NoAdminBypass_AdminMustAlsoPay() public {
        // Admin (t2n ka owner) ke paas bhi free-mint ka koi raasta nahi — usay bhi 5 KHC dena hoga.
        // Bina approve kiye admin buyNFT kare to allowance revert.
        vm.prank(admin);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, address(t2n), 0, PRICE
            )
        );
        t2n.buyNFT();

        // Approve karke pay kare to normal purchase (koi special free path nahi).
        uint256 adminBefore = khc.balanceOf(admin);
        _approve(admin, PRICE);
        vm.prank(admin);
        t2n.buyNFT();
        assertEq(khc.balanceOf(admin), adminBefore - PRICE);
    }

    // ---------------------------------------------------------------------
    // Reentrancy
    // ---------------------------------------------------------------------

    function test_Reentrancy_Blocked() public {
        ReentrantBuyer attacker = new ReentrantBuyer(t2n, IERC20(address(khc)));
        vm.prank(admin);
        khc.transfer(address(attacker), 20 * ONE); // attacker ke paas KHC

        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        attacker.attack();

        // Koi NFT mint nahi hua, cursor aage nahi badha (sab revert).
        assertEq(nft.balanceOf(address(attacker)), 0);
        assertEq(t2n.purchasedCount(), 0);
    }

    // ---------------------------------------------------------------------
    // Treasury withdraw
    // ---------------------------------------------------------------------

    function test_WithdrawTokens_OwnerOnly() public {
        _approve(ali, PRICE);
        vm.prank(ali);
        t2n.buyNFT(); // t2n ke paas ab 5 KHC

        uint256 ahmedBefore = khc.balanceOf(ahmed);
        vm.prank(admin);
        t2n.withdrawTokens(ahmed, PRICE);

        assertEq(khc.balanceOf(ahmed), ahmedBefore + PRICE);
        assertEq(khc.balanceOf(address(t2n)), 0);
    }

    function test_NonOwnerCannotWithdraw() public {
        _approve(ali, PRICE);
        vm.prank(ali);
        t2n.buyNFT();

        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ali)
        );
        t2n.withdrawTokens(ali, PRICE);
    }

    // ---------------------------------------------------------------------
    // Fuzz: kai buyers, har ek ko exactly 1 NFT + sequential ID
    // ---------------------------------------------------------------------

    function testFuzz_MultipleBuyers(uint8 n) public {
        uint256 count = bound(uint256(n), 1, 2); // sirf 2 URIs registered hain
        for (uint256 i = 0; i < count; i++) {
            address buyer = makeAddr(string(abi.encodePacked("buyer", i)));
            vm.prank(admin);
            khc.transfer(buyer, PRICE);
            _approve(buyer, PRICE);
            vm.prank(buyer);
            uint256 id = t2n.buyNFT();
            assertEq(id, i + 1);
            assertEq(nft.ownerOf(id), buyer);
        }
        assertEq(t2n.purchasedCount(), count);
    }
}
