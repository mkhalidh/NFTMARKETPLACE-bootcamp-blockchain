// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {KhalidNFT} from "../src/KhalidNFT.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
// OZ v5 ERC721 custom errors (ERC721NonexistentToken, ERC721InvalidReceiver, etc.)
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";

contract KhalidNFTTest is Test {
    KhalidNFT internal nft;

    address internal admin = makeAddr("admin"); // Account 1 — owner
    address internal ali = makeAddr("ali"); // Account 2
    address internal ahmed = makeAddr("ahmed"); // Account 3
    address internal bob = makeAddr("bob"); // Account 4

    // Aapki real Pinata metadata URIs (image nahi — metadata JSON ki URI).
    string internal constant URI_1 =
        "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";
    string internal constant URI_2 =
        "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy";

    // Event ka copy (expectEmit ke liye signature match karna zaroori).
    event NFTMinted(address indexed to, uint256 indexed tokenId, string uri);

    function setUp() public {
        nft = new KhalidNFT(admin, "Khalid NFT", "KNFT");
    }

    // ---------------------------------------------------------------------
    // Metadata & ownership
    // ---------------------------------------------------------------------

    function test_NameAndSymbol() public view {
        assertEq(nft.name(), "Khalid NFT");
        assertEq(nft.symbol(), "KNFT");
    }

    function test_OwnerIsAdmin() public view {
        assertEq(nft.owner(), admin);
    }

    function test_TotalMintedStartsAtZero() public view {
        assertEq(nft.totalMinted(), 0);
    }

    // ---------------------------------------------------------------------
    // Minting: owner only, incrementing unique IDs, per-token URI
    // ---------------------------------------------------------------------

    function test_OwnerCanMint_AndIdsIncrement() public {
        vm.startPrank(admin);
        uint256 id1 = nft.safeMint(ali, URI_1);
        uint256 id2 = nft.safeMint(ahmed, URI_2);
        vm.stopPrank();

        assertEq(id1, 1); // pehla NFT = #1
        assertEq(id2, 2); // doosra NFT = #2
        assertEq(nft.totalMinted(), 2);
    }

    function test_PerTokenURIStoredSeparately() public {
        vm.startPrank(admin);
        nft.safeMint(ali, URI_1);
        nft.safeMint(ahmed, URI_2);
        vm.stopPrank();

        // Alag token IDs ki alag metadata URI (unique IDs ≠ same artwork).
        assertEq(nft.tokenURI(1), URI_1);
        assertEq(nft.tokenURI(2), URI_2);
    }

    function test_BalanceOfAndOwnerOf() public {
        vm.prank(admin);
        nft.safeMint(ali, URI_1);

        assertEq(nft.balanceOf(ali), 1);
        assertEq(nft.ownerOf(1), ali);
    }

    function test_MintEmitsEvent() public {
        vm.expectEmit(true, true, false, true);
        emit NFTMinted(ali, 1, URI_1);

        vm.prank(admin);
        nft.safeMint(ali, URI_1);
    }

    // ---------------------------------------------------------------------
    // Security: unauthorized mint, invalid address, nonexistent token
    // ---------------------------------------------------------------------

    function test_NonOwnerCannotMint() public {
        vm.prank(ali); // Ali owner nahi
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ali)
        );
        nft.safeMint(ali, URI_1);
    }

    function test_MintToZeroAddressReverts() public {
        vm.prank(admin);
        vm.expectRevert(
            abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(0))
        );
        nft.safeMint(address(0), URI_1);
    }

    function test_TokenURINonexistentReverts() public {
        // Token #99 abhi mint hi nahi hua.
        vm.expectRevert(
            abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, uint256(99))
        );
        nft.tokenURI(99);
    }

    function test_OwnerOfNonexistentReverts() public {
        vm.expectRevert(
            abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, uint256(1))
        );
        nft.ownerOf(1);
    }

    // ---------------------------------------------------------------------
    // Transfers & approvals (NFT holder apna token move/approve kar sakta hai)
    // ---------------------------------------------------------------------

    function test_NftTransfer() public {
        vm.prank(admin);
        nft.safeMint(ali, URI_1); // Ali ko NFT #1

        vm.prank(ali);
        nft.transferFrom(ali, ahmed, 1); // Ali → Ahmed

        assertEq(nft.ownerOf(1), ahmed);
        assertEq(nft.balanceOf(ali), 0);
        assertEq(nft.balanceOf(ahmed), 1);
    }

    function test_NftApprovalThenTransferByApproved() public {
        vm.prank(admin);
        nft.safeMint(ali, URI_1);

        // Ali, Ahmed ko token #1 ke liye approve karta hai.
        vm.prank(ali);
        nft.approve(ahmed, 1);
        assertEq(nft.getApproved(1), ahmed);

        // Ab Ahmed (approved) token #1 ko Bob ko bhej sakta hai.
        vm.prank(ahmed);
        nft.transferFrom(ali, bob, 1);
        assertEq(nft.ownerOf(1), bob);
    }

    function test_TransferByNonOwnerNonApprovedReverts() public {
        vm.prank(admin);
        nft.safeMint(ali, URI_1);

        // Bob na owner hai na approved → transfer revert.
        vm.prank(bob);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC721Errors.ERC721InsufficientApproval.selector, bob, uint256(1)
            )
        );
        nft.transferFrom(ali, bob, 1);
    }

    // ---------------------------------------------------------------------
    // Phase 3 compatibility: ownership transfer to TokenToNFT (simulated)
    // ---------------------------------------------------------------------

    function test_OwnershipTransferToTokenToNFT() public {
        // Phase 3 me TokenToNFT contract owner banega. Yahan ek dummy address se
        // simulate karte hain.
        address tokenToNFT = makeAddr("tokenToNFT");

        vm.prank(admin);
        nft.transferOwnership(tokenToNFT);
        assertEq(nft.owner(), tokenToNFT);

        // Purana admin ab mint NAHI kar sakta (no admin bypass).
        vm.prank(admin);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, admin)
        );
        nft.safeMint(admin, URI_1);

        // Naya owner (TokenToNFT) mint kar sakta hai.
        vm.prank(tokenToNFT);
        uint256 id = nft.safeMint(ali, URI_1);
        assertEq(id, 1);
        assertEq(nft.ownerOf(1), ali);
    }

    // ---------------------------------------------------------------------
    // Fuzz: repeated mints hamesha sequential unique IDs dete hain
    // ---------------------------------------------------------------------

    function testFuzz_SequentialUniqueIds(uint8 count) public {
        vm.assume(count > 0 && count <= 20);

        vm.startPrank(admin);
        for (uint256 i = 1; i <= count; i++) {
            uint256 id = nft.safeMint(ali, URI_1);
            assertEq(id, i); // har mint ka ID sequential
        }
        vm.stopPrank();

        assertEq(nft.totalMinted(), count);
        assertEq(nft.balanceOf(ali), count);
    }
}
