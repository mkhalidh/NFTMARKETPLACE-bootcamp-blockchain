// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {NFTFactory} from "../src/NFTFactory.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
import {KhalidNFT} from "../src/KhalidNFT.sol";
import {TokenToNFT} from "../src/TokenToNFT.sol";
import {MockUSDC} from "./mocks/MockUSDC.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";

contract NFTFactoryTest is Test {
    NFTFactory internal factory;
    MockUSDC internal usdc;

    address internal ali = makeAddr("ali"); // Account 1 — project creator
    address internal ahmed = makeAddr("ahmed"); // Account 2 — another creator
    address internal buyer = makeAddr("buyer");

    uint256 internal constant ONE = 1e18;
    uint256 internal constant USDC_1 = 1_000_000; // 1 USDC

    string internal constant URI_1 =
        "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";

    function setUp() public {
        factory = new NFTFactory();
        usdc = new MockUSDC();
    }

    // Default "Khalid" project params (NFT price 5, rate 10, supply 1,000,000).
    function _khalidParams() internal view returns (NFTFactory.ProjectParams memory) {
        return NFTFactory.ProjectParams({
            tokenName: "Khalid Token",
            tokenSymbol: "KHC",
            initialSupplyWholeTokens: 1_000_000,
            nftName: "Khalid NFT Collection",
            nftSymbol: "KNFT",
            nftPriceTokens: 5,
            khcPerUsdc: 10,
            usdc: address(usdc)
        });
    }

    // Helper: `creator` ek project banaye; typed instances return.
    function _create(address creator, NFTFactory.ProjectParams memory p)
        internal
        returns (KhalidToken token, KhalidNFT nft, TokenToNFT t2n)
    {
        vm.prank(creator);
        (address t, address n, address tn) = factory.createProject(p);
        return (KhalidToken(t), KhalidNFT(n), TokenToNFT(tn));
    }

    // ---------------------------------------------------------------------
    // 1. Factory creates all three
    // ---------------------------------------------------------------------

    function test_CreatesAllThreeContracts() public {
        (KhalidToken token, KhalidNFT nft, TokenToNFT t2n) = _create(ali, _khalidParams());
        assertTrue(address(token).code.length > 0);
        assertTrue(address(nft).code.length > 0);
        assertTrue(address(t2n).code.length > 0);
    }

    // ---------------------------------------------------------------------
    // 2 & 3. Project-specific names/symbols
    // ---------------------------------------------------------------------

    function test_ProjectTokenNameSymbol() public {
        (KhalidToken token,,) = _create(ali, _khalidParams());
        assertEq(token.name(), "Khalid Token");
        assertEq(token.symbol(), "KHC");
    }

    function test_ProjectNFTNameSymbol() public {
        (, KhalidNFT nft,) = _create(ali, _khalidParams());
        assertEq(nft.name(), "Khalid NFT Collection");
        assertEq(nft.symbol(), "KNFT");
    }

    // ---------------------------------------------------------------------
    // 4 & 5. Supply + configurable price
    // ---------------------------------------------------------------------

    function test_InitialSupplyToCreator() public {
        (KhalidToken token,,) = _create(ali, _khalidParams());
        assertEq(token.totalSupply(), 1_000_000 * ONE);
        assertEq(token.balanceOf(ali), 1_000_000 * ONE);
    }

    function test_ConfigurableNFTPrice() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.nftPriceTokens = 3; // custom price
        (,, TokenToNFT t2n) = _create(ali, p);
        assertEq(t2n.nftPriceTokens(), 3);
        assertEq(t2n.nftPrice(), 3 * ONE);
    }

    function test_ConfigurableRate() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.khcPerUsdc = 25;
        (,, TokenToNFT t2n) = _create(ali, p);
        assertEq(t2n.khcPerUsdc(), 25);
        assertEq(t2n.quoteKHCForUSDC(USDC_1), 25 * ONE);
    }

    // ---------------------------------------------------------------------
    // 6, 7, 8. Ownership wiring
    // ---------------------------------------------------------------------

    function test_ERC20OwnerIsCreator() public {
        (KhalidToken token,,) = _create(ali, _khalidParams());
        assertEq(token.owner(), ali);
    }

    function test_TokenToNFTOwnerIsCreator() public {
        (,, TokenToNFT t2n) = _create(ali, _khalidParams());
        assertEq(t2n.owner(), ali);
    }

    function test_NFTOwnerIsTokenToNFT() public {
        (, KhalidNFT nft, TokenToNFT t2n) = _create(ali, _khalidParams());
        assertEq(nft.owner(), address(t2n));
        assertTrue(t2n.ownsNFTContract());
    }

    // ---------------------------------------------------------------------
    // 9. Factory retains NO ownership
    // ---------------------------------------------------------------------

    function test_FactoryRetainsNoOwnership() public {
        (KhalidToken token, KhalidNFT nft, TokenToNFT t2n) = _create(ali, _khalidParams());
        assertTrue(token.owner() != address(factory));
        assertTrue(nft.owner() != address(factory));
        assertTrue(t2n.owner() != address(factory));
    }

    // ---------------------------------------------------------------------
    // 10 & 11. Two independent projects + cross-project isolation
    // ---------------------------------------------------------------------

    function test_TwoUsersIndependentProjects() public {
        (KhalidToken tA, KhalidNFT nA, TokenToNFT tnA) = _create(ali, _khalidParams());

        NFTFactory.ProjectParams memory pB = _khalidParams();
        pB.tokenName = "Ahmed Token";
        pB.tokenSymbol = "AHT";
        (KhalidToken tB, KhalidNFT nB, TokenToNFT tnB) = _create(ahmed, pB);

        // Alag addresses
        assertTrue(address(tA) != address(tB));
        assertTrue(address(nA) != address(nB));
        assertTrue(address(tnA) != address(tnB));

        // Alag owners
        assertEq(tA.owner(), ali);
        assertEq(tB.owner(), ahmed);
        assertEq(tB.symbol(), "AHT");

        assertEq(factory.projectCount(), 2);
    }

    function test_CrossProjectIsolation_BalancesSeparate() public {
        (KhalidToken tA,,) = _create(ali, _khalidParams());
        (KhalidToken tB,,) = _create(ahmed, _khalidParams());

        // Ali ke paas sirf apne token hain, Ahmed ke token me 0.
        assertEq(tA.balanceOf(ali), 1_000_000 * ONE);
        assertEq(tA.balanceOf(ahmed), 0);
        assertEq(tB.balanceOf(ahmed), 1_000_000 * ONE);
        assertEq(tB.balanceOf(ali), 0);
    }

    // ---------------------------------------------------------------------
    // 12. User cannot mint another project's ERC20
    // ---------------------------------------------------------------------

    function test_UserCannotMintAnotherProjectsERC20() public {
        (KhalidToken tA,,) = _create(ali, _khalidParams());

        // Ahmed, Ali ke token par mint try kare → revert (owner = ali).
        vm.prank(ahmed);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ahmed)
        );
        tA.mint(ahmed, 1000 * ONE);
    }

    // ---------------------------------------------------------------------
    // 13. User cannot mint NFT without payment (direct safeMint blocked)
    // ---------------------------------------------------------------------

    function test_UserCannotMintNFTDirectly() public {
        (, KhalidNFT nft,) = _create(ali, _khalidParams());

        // Owner = TokenToNFT. Ali (creator) bhi direct mint nahi kar sakta.
        vm.prank(ali);
        vm.expectRevert(
            abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, ali)
        );
        nft.safeMint(ali, URI_1);
    }

    // ---------------------------------------------------------------------
    // 14 & 15. Successful payment = 1 NFT; bad allowance reverts
    // ---------------------------------------------------------------------

    function test_SuccessfulPaymentProducesOneNFT() public {
        (KhalidToken token, KhalidNFT nft, TokenToNFT t2n) = _create(ali, _khalidParams());

        // Creator (ali) metadata register kare + buyer ko 5 KHC de.
        vm.startPrank(ali);
        string[] memory uris = new string[](1);
        uris[0] = URI_1;
        t2n.addMetadataURIs(uris);
        token.transfer(buyer, 5 * ONE);
        vm.stopPrank();

        // Buyer approve + buyNFT.
        vm.prank(buyer);
        token.approve(address(t2n), 5 * ONE);
        vm.prank(buyer);
        uint256 id = t2n.buyNFT();

        assertEq(id, 1);
        assertEq(nft.ownerOf(1), buyer);
        assertEq(nft.balanceOf(buyer), 1);
        assertEq(token.balanceOf(buyer), 0); // 5 KHC chale gaye
    }

    function test_BuyNFT_WithoutAllowanceReverts() public {
        (KhalidToken token,, TokenToNFT t2n) = _create(ali, _khalidParams());
        vm.startPrank(ali);
        string[] memory uris = new string[](1);
        uris[0] = URI_1;
        t2n.addMetadataURIs(uris);
        token.transfer(buyer, 5 * ONE);
        vm.stopPrank();

        // Bina approve ke buyNFT → allowance revert.
        vm.prank(buyer);
        vm.expectRevert(
            abi.encodeWithSelector(
                IERC20Errors.ERC20InsufficientAllowance.selector, address(t2n), 0, 5 * ONE
            )
        );
        t2n.buyNFT();
    }

    // ---------------------------------------------------------------------
    // 16. Invalid factory params revert
    // ---------------------------------------------------------------------

    function test_InvalidParams_ZeroUSDC() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.usdc = address(0);
        vm.prank(ali);
        vm.expectRevert(NFTFactory.ZeroUSDC.selector);
        factory.createProject(p);
    }

    function test_InvalidParams_ZeroSupply() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.initialSupplyWholeTokens = 0;
        vm.prank(ali);
        vm.expectRevert(NFTFactory.ZeroSupply.selector);
        factory.createProject(p);
    }

    function test_InvalidParams_ZeroPrice() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.nftPriceTokens = 0;
        vm.prank(ali);
        vm.expectRevert(NFTFactory.ZeroPrice.selector);
        factory.createProject(p);
    }

    function test_InvalidParams_ZeroRate() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.khcPerUsdc = 0;
        vm.prank(ali);
        vm.expectRevert(NFTFactory.ZeroRate.selector);
        factory.createProject(p);
    }

    function test_InvalidParams_EmptySymbol() public {
        NFTFactory.ProjectParams memory p = _khalidParams();
        p.tokenSymbol = "";
        vm.prank(ali);
        vm.expectRevert(NFTFactory.EmptySymbol.selector);
        factory.createProject(p);
    }

    // ---------------------------------------------------------------------
    // 17. Registry addresses correct
    // ---------------------------------------------------------------------

    function test_RegistryStoresCorrectAddresses() public {
        vm.prank(ali);
        (address t, address n, address tn) = factory.createProject(_khalidParams());

        assertEq(factory.projectCount(), 1);
        NFTFactory.Project memory p = factory.getProject(0);
        assertEq(p.creator, ali);
        assertEq(p.token, t);
        assertEq(p.nft, n);
        assertEq(p.tokenToNFT, tn);

        uint256[] memory ids = factory.getProjectsByCreator(ali);
        assertEq(ids.length, 1);
        assertEq(ids[0], 0);
    }

    function test_ProjectCreatedEventEmitted() public {
        // projectId 0, creator ali; addresses unknown pehle se, isliye sirf topic1+topic2 check.
        vm.expectEmit(true, true, false, false, address(factory));
        emit NFTFactory.ProjectCreated(0, ali, address(0), address(0), address(0));
        vm.prank(ali);
        factory.createProject(_khalidParams());
    }

    // ---------------------------------------------------------------------
    // 18. USDC purchase works with project-specific token + rate
    // ---------------------------------------------------------------------

    function test_USDCPurchaseWithProjectToken() public {
        (KhalidToken token,, TokenToNFT t2n) = _create(ali, _khalidParams());

        // Creator KHC inventory deposit kare.
        vm.startPrank(ali);
        token.approve(address(t2n), 1000 * ONE);
        t2n.depositKHCInventory(1000 * ONE);
        vm.stopPrank();

        // Buyer USDC se KHC khareede (rate 10 → 1 USDC = 10 KHC).
        usdc.mint(buyer, USDC_1);
        vm.prank(buyer);
        usdc.approve(address(t2n), USDC_1);
        vm.prank(buyer);
        uint256 got = t2n.buyTokensWithUSDC(USDC_1);

        assertEq(got, 10 * ONE);
        assertEq(token.balanceOf(buyer), 10 * ONE);
        assertEq(t2n.usdcCollected(), USDC_1);
    }
}
