#!/usr/bin/env bash
# One-shot LOCAL setup. Run it AFTER `anvil` is already running in another terminal,
# on a FRESH anvil (so the deterministic addresses below are correct).
#
# Usage:
#   bash script/setup-local.sh [ADMIN_ADDRESS]
#
# It:
#   - deploys MockUSDC + NFTFactory + the Khalid project (already stocked:
#     10,000 KHC inventory + 2 approved NFT metadata URIs)
#   - funds Anvil accounts[1..3] with 10,000 MockUSDC each (buyers)
#   - if ADMIN_ADDRESS is given, makes it the Khalid project admin and funds it
#     (100 ETH + 200,000 KHC + 100,000 USDC) so you can test admin + buyer flows
#     from your own MetaMask account.

RPC=http://127.0.0.1:8545
# Anvil default account[0] — a PUBLIC test key, safe for local only.
K0=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Deterministic fresh-anvil addresses produced by DeployLocal (same every time):
F=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512   # NFTFactory
U=0x5FbDB2315678afecb367f032d93F642f64180aa3   # MockUSDC
T=0xCafac3dD18aC6c6e92c921884f9E4176737C052c   # KhalidToken
S=0xbf9fBFf01664500A33080Da5d437028b07DFcC55   # TokenToNFT

echo "Deploying (MockUSDC + NFTFactory + stocked Khalid project)..."
forge script script/DeployLocal.s.sol --rpc-url $RPC --broadcast --private-key $K0 > /dev/null
echo "  NFTFactory = $F"
echo "  MockUSDC   = $U"

ADMIN=${1:-}
if [ -n "$ADMIN" ]; then
  echo "Making $ADMIN the Khalid admin + funding it..."
  cast rpc anvil_setBalance "$ADMIN" 0x56BC75E2D63100000 --rpc-url $RPC > /dev/null   # 100 ETH
  cast send $T "transfer(address,uint256)" "$ADMIN" 200000000000000000000000 --private-key $K0 --rpc-url $RPC > /dev/null
  cast send $U "mint(address,uint256)" "$ADMIN" 100000000000 --private-key $K0 --rpc-url $RPC > /dev/null
  cast send $T "transferOwnership(address)" "$ADMIN" --private-key $K0 --rpc-url $RPC > /dev/null
  cast send $S "transferOwnership(address)" "$ADMIN" --private-key $K0 --rpc-url $RPC > /dev/null
  echo "  $ADMIN now owns Khalid (stocked) and has 100 ETH + 200,000 KHC + 100,000 USDC"
fi

echo ""
echo "Now put these in frontend/.env, then run:  cd frontend && npm run dev"
echo "  VITE_CHAIN_ID=31337"
echo "  VITE_FACTORY_ADDRESS=$F"
echo "  VITE_USDC_ADDRESS=$U"
