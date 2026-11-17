// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {NFTFactory} from "../src/NFTFactory.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
import {TokenToNFT} from "../src/TokenToNFT.sol";

/**
 * @title Deploy
 * @notice Sepolia deployment: pehle NFTFactory deploy, phir uske through initial "Khalid" project
 *         create. Project create hone ke baad creator (= deployer) KHC inventory deposit + approved
 *         metadata register karta hai.
 *
 * @dev CHALANE KA TARIQA:
 *   DRY-RUN:  forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR>
 *   DEPLOY:   forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR> --broadcast --verify
 *
 *   Required env (.env): SEPOLIA_RPC_URL, ETHERSCAN_API_KEY, SEPOLIA_USDC_ADDRESS.
 *
 *   OWNERSHIP NOTE: `createProject` factory ko call karta hai; us call me msg.sender = deployer (EOA),
 *   isliye token/TokenToNFT ka owner = deployer, aur NFT ka owner = TokenToNFT. Factory kuch own nahi karti.
 *   Inventory + metadata deployer (owner) khud set karta hai — factory ye nahi kar sakti (uske paas KHC nahi).
 */
contract Deploy is Script {
    uint256 public constant KHC_INVENTORY = 10_000 ether; // 10,000 KHC USDC-sale inventory

    function run() external {
        address usdc = vm.envAddress("SEPOLIA_USDC_ADDRESS");
        require(usdc != address(0), "SEPOLIA_USDC_ADDRESS missing in .env");

        vm.startBroadcast();
        address creator = msg.sender; // deployer EOA = project admin

        // 1. Factory deploy.
        NFTFactory factory = new NFTFactory();

        // 2. Initial Khalid project factory ke through create.
        NFTFactory.ProjectParams memory p = NFTFactory.ProjectParams({
            tokenName: "Khalid Token",
            tokenSymbol: "KHC",
            initialSupplyWholeTokens: 1_000_000,
            nftName: "Khalid NFT Collection",
            nftSymbol: "KNFT",
            nftPriceTokens: 5, // 5 KHC per NFT
            khcPerUsdc: 10, // 1 USDC = 10 KHC
            usdc: usdc
        });
        (address token, address nft, address t2n) = factory.createProject(p);

        // 3. Creator (= deployer, owner) KHC inventory deposit kare (factory nahi kar sakti).
        KhalidToken(token).approve(t2n, KHC_INVENTORY);
        TokenToNFT(t2n).depositKHCInventory(KHC_INVENTORY);

        // 4. Creator approved metadata register kare.
        string[] memory uris = new string[](2);
        uris[0] = "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";
        uris[1] = "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy";
        TokenToNFT(t2n).addMetadataURIs(uris);

        vm.stopBroadcast();

        // --- Verification logs ---
        console2.log("=== DEPLOYED (Sepolia) ===");
        console2.log("NFTFactory:         ", address(factory));
        console2.log("Creator / admin:    ", creator);
        console2.log("KhalidToken (KHC):  ", token);
        console2.log("KhalidNFT (KNFT):   ", nft);
        console2.log("TokenToNFT:         ", t2n);
        console2.log("USDC (verified):    ", usdc);
        console2.log("NFT owner == T2N?   ", TokenToNFT(t2n).ownsNFTContract());
        console2.log("KHC inventory (raw):", TokenToNFT(t2n).khcInventory());
        console2.log("Metadata available: ", TokenToNFT(t2n).availableMetadata());

        // Public addresses deployments/sepolia.json me.
        string memory json = "deployment";
        vm.serializeAddress(json, "NFTFactory", address(factory));
        vm.serializeAddress(json, "creator", creator);
        vm.serializeAddress(json, "USDC", usdc);
        vm.serializeAddress(json, "KhalidToken", token);
        vm.serializeAddress(json, "KhalidNFT", nft);
        string memory finalJson = vm.serializeAddress(json, "TokenToNFT", t2n);
        vm.writeJson(finalJson, "./deployments/sepolia.json");
    }
}
