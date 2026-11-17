// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// Script: Foundry ka deployment base (vm cheatcodes + broadcast). forge-std se.
import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {KhalidToken} from "../src/KhalidToken.sol";
import {KhalidNFT} from "../src/KhalidNFT.sol";
import {TokenToNFT} from "../src/TokenToNFT.sol";

/**
 * @title Deploy
 * @notice Teenon contracts ko sahi tarteeb se Sepolia par deploy karta hai, NFT ki
 *         ownership TokenToNFT ko transfer karta hai, KHC inventory supply karta hai,
 *         aur approved metadata URIs register karta hai — sab ek transaction-sequence me.
 *
 * @dev CHALANE KA TARIQA (do steps):
 *   1) DRY-RUN (simulate, kuch broadcast nahi — review ke liye):
 *        forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR>
 *   2) REAL DEPLOY (asli transactions + Etherscan verify):
 *        forge script script/Deploy.s.sol --rpc-url sepolia --account deployer --sender <ADDR> --broadcast --verify
 *
 *   Required env (.env): SEPOLIA_RPC_URL, ETHERSCAN_API_KEY, SEPOLIA_USDC_ADDRESS.
 *   Signing: `--account deployer` (keystore) — PRIVATE_KEY source me kabhi nahi.
 */
contract Deploy is Script {
    // Kitni KHC inventory TokenToNFT ko deni hai (USDC buyers ko bechne ke liye).
    uint256 public constant KHC_INVENTORY = 10_000 ether; // 10,000 KHC (admin ke paas 1,000,000 hain)

    function run() external {
        // Verified Sepolia USDC address .env se (hardcode nahi).
        address usdc = vm.envAddress("SEPOLIA_USDC_ADDRESS");
        require(usdc != address(0), "SEPOLIA_USDC_ADDRESS missing in .env");

        vm.startBroadcast();
        // Broadcast ke andar msg.sender = jo wallet sign kar raha (deployer). Yehi admin banega.
        address admin = msg.sender;

        // 1. ERC20 token (admin ko 1,000,000 KHC).
        KhalidToken khc = new KhalidToken(admin);

        // 2. ERC721 NFT (abhi owner = admin).
        KhalidNFT nft = new KhalidNFT(admin);

        // 3. TokenToNFT (KHC + NFT + verified USDC ke addresses ke sath).
        TokenToNFT t2n = new TokenToNFT(admin, address(khc), address(nft), usdc);

        // 4. NFT ki ownership TokenToNFT ko do — ab sirf wahi (valid payment par) mint karega.
        nft.transferOwnership(address(t2n));

        // 5. KHC inventory TokenToNFT me supply (approve → deposit).
        khc.approve(address(t2n), KHC_INVENTORY);
        t2n.depositKHCInventory(KHC_INVENTORY);

        // 6. Approved NFT metadata URIs register (IPFS). Buyer koi URI nahi de sakta.
        string[] memory uris = new string[](2);
        uris[0] = "ipfs://bafkreicjwargrdmmzmkq6co7jlotdl2gddnjbpbperyrygvbnnyriaqz4q";
        uris[1] = "ipfs://bafkreieotfanv53h5j3nnfifu2c5efvem2corkwwzar3ra4q4pdwj3xwoy";
        t2n.addMetadataURIs(uris);

        vm.stopBroadcast();

        // --- Verification logs (broadcast ke baad, read-only) ---
        console2.log("=== DEPLOYED (Sepolia) ===");
        console2.log("Admin / deployer:   ", admin);
        console2.log("KhalidToken (KHC):  ", address(khc));
        console2.log("KhalidNFT (KNFT):   ", address(nft));
        console2.log("TokenToNFT:         ", address(t2n));
        console2.log("USDC (verified):    ", usdc);
        console2.log("NFT owner == T2N?   ", nft.owner() == address(t2n));
        console2.log("KHC inventory (raw):", t2n.khcInventory());
        console2.log("Metadata available: ", t2n.availableMetadata());

        // Public addresses ko deployments/sepolia.json me likho.
        string memory json = "deployment";
        vm.serializeAddress(json, "admin", admin);
        vm.serializeAddress(json, "USDC", usdc);
        vm.serializeAddress(json, "KhalidToken", address(khc));
        vm.serializeAddress(json, "KhalidNFT", address(nft));
        string memory finalJson = vm.serializeAddress(json, "TokenToNFT", address(t2n));
        vm.writeJson(finalJson, "./deployments/sepolia.json");
    }
}
