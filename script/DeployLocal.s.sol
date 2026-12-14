// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {NFTFactory} from "../src/NFTFactory.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
import {TokenToNFT} from "../src/TokenToNFT.sol";
import {MockUSDC} from "../test/mocks/MockUSDC.sol";

/**
 * @title DeployLocal
 * @notice LOCAL ANVIL deployment (chain 31337). Same business workflow as Sepolia, but:
 *         - deploys a MockUSDC (6 decimals) instead of using Circle's USDC
 *         - mints MockUSDC to the first few Anvil accounts so they can act as buyers
 *
 * @dev Run (after `anvil` is running in another terminal):
 *   forge script script/DeployLocal.s.sol --rpc-url http://127.0.0.1:8545 --broadcast \
 *     --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
 *   (that key is Anvil's default account[0] — a PUBLIC test key, safe for local only.)
 *
 *   The broadcaster (account[0]) becomes the Khalid project creator/admin. Buyers are
 *   account[1..3], who each get 10,000 MockUSDC to test purchases.
 */
contract DeployLocal is Script {
    uint256 public constant KHC_INVENTORY = 10_000 ether; // 10,000 KHC for the USDC sale

    // Anvil deterministic accounts (public test addresses).
    address constant ANVIL_1 = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
    address constant ANVIL_2 = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC;
    address constant ANVIL_3 = 0x90F79bf6EB2c4f870365E785982E1f101E93b906;

    function run() external {
        vm.startBroadcast();
        address creator = msg.sender; // Anvil account[0] = project admin

        // 1. MockUSDC (local stand-in for Circle USDC).
        MockUSDC usdc = new MockUSDC();

        // 2. Factory.
        NFTFactory factory = new NFTFactory();

        // 3. Khalid project via factory (creator = msg.sender).
        NFTFactory.ProjectParams memory p = NFTFactory.ProjectParams({
            tokenName: "Khalid Token",
            tokenSymbol: "KHC",
            initialSupplyWholeTokens: 1_000_000,
            nftName: "Khalid NFT Collection",
            nftSymbol: "KNFT",
            nftPriceTokens: 5,
            khcPerUsdc: 10,
            usdc: address(usdc)
        });
        (address token, address nft, address t2n) = factory.createProject(p);

        // 4. Creator stocks the sale (factory can't — creator holds the supply).
        KhalidToken(token).approve(t2n, KHC_INVENTORY);
        TokenToNFT(t2n).depositKHCInventory(KHC_INVENTORY);
        string[] memory uris = new string[](2);
        uris[0] = "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";
        uris[1] = "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy";
        TokenToNFT(t2n).addMetadataURIs(uris);

        // 5. Give test USDC: admin (creator) 100,000 + buyers 10,000 each.
        usdc.mint(creator, 100_000e6);
        usdc.mint(ANVIL_1, 10_000e6);
        usdc.mint(ANVIL_2, 10_000e6);
        usdc.mint(ANVIL_3, 10_000e6);

        vm.stopBroadcast();

        console2.log("=== DEPLOYED (Anvil local) ===");
        console2.log("NFTFactory:   ", address(factory));
        console2.log("MockUSDC:     ", address(usdc));
        console2.log("Creator/admin:", creator);
        console2.log("KhalidToken:  ", token);
        console2.log("KhalidNFT:    ", nft);
        console2.log("TokenToNFT:   ", t2n);
        console2.log("NFT owner==T2N", TokenToNFT(t2n).ownsNFTContract());

        string memory json = "local";
        vm.serializeAddress(json, "NFTFactory", address(factory));
        vm.serializeAddress(json, "MockUSDC", address(usdc));
        vm.serializeAddress(json, "creator", creator);
        vm.serializeAddress(json, "KhalidToken", token);
        vm.serializeAddress(json, "KhalidNFT", nft);
        string memory finalJson = vm.serializeAddress(json, "TokenToNFT", t2n);
        vm.writeJson(finalJson, "./deployments/local.json");
    }
}
