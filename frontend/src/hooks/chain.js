import { useCallback, useEffect, useState } from 'react'
import { Contract } from 'ethers'
import { useWallet } from '../lib/wallet'
import { FACTORY_ABI, ERC20_ABI, NFT_ABI, TOKEN_TO_NFT_ABI } from '../config/abis'
import { FACTORY_ADDRESS, IS_CONFIGURED } from '../config/contracts'

// Read-only contract bound to the public/wallet provider.
function readContract(provider, address, abi) {
  return new Contract(address, abi, provider)
}

// Pull the lightweight summary a project card needs.
async function loadSummary(provider, id, p) {
  const token = readContract(provider, p.token, ERC20_ABI)
  const nft = readContract(provider, p.nft, NFT_ABI)
  const sale = readContract(provider, p.tokenToNFT, TOKEN_TO_NFT_ABI)
  const [tokenName, tokenSymbol, nftName, priceTokens, rate, available, minted] = await Promise.all([
    token.name(),
    token.symbol(),
    nft.name(),
    sale.nftPriceTokens(),
    sale.khcPerUsdc(),
    sale.availableMetadata(),
    nft.totalMinted(),
  ])
  return {
    id,
    creator: p.creator,
    token: p.token,
    nft: p.nft,
    tokenToNFT: p.tokenToNFT,
    tokenName,
    tokenSymbol,
    nftName,
    priceTokens, // bigint whole tokens
    rate, // bigint whole KHC per USDC
    available: Number(available),
    minted: Number(minted),
  }
}

export function useProjects() {
  const { readProvider } = useWallet()
  const [state, setState] = useState({ loading: true, error: null, projects: [] })

  const load = useCallback(async () => {
    if (!IS_CONFIGURED) return setState({ loading: false, error: null, projects: [], notConfigured: true })
    if (!readProvider) return setState({ loading: false, error: 'No RPC available. Connect a wallet.', projects: [] })
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const factory = readContract(readProvider, FACTORY_ADDRESS, FACTORY_ABI)
      const count = Number(await factory.projectCount())
      const raw = await Promise.all(Array.from({ length: count }, (_, i) => factory.getProject(i)))
      const projects = await Promise.all(raw.map((p, i) => loadSummary(readProvider, i, p)))
      setState({ loading: false, error: null, projects: projects.reverse() }) // newest first
    } catch (e) {
      setState({ loading: false, error: e?.shortMessage || e?.message || 'Failed to read factory', projects: [] })
    }
  }, [readProvider])

  useEffect(() => {
    load()
  }, [load])

  return { ...state, reload: load }
}

// Full detail for one project id.
export function useProject(id) {
  const { readProvider, account } = useWallet()
  const [state, setState] = useState({ loading: true, error: null, data: null })

  const load = useCallback(async () => {
    if (!IS_CONFIGURED) return setState({ loading: false, error: null, data: null, notConfigured: true })
    if (!readProvider) return setState({ loading: false, error: 'No RPC available. Connect a wallet.', data: null })
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const factory = readContract(readProvider, FACTORY_ADDRESS, FACTORY_ABI)
      const p = await factory.getProject(id)
      const token = readContract(readProvider, p.token, ERC20_ABI)
      const nft = readContract(readProvider, p.nft, NFT_ABI)
      const sale = readContract(readProvider, p.tokenToNFT, TOKEN_TO_NFT_ABI)

      const [
        tokenName, tokenSymbol, tokenDecimals, totalSupply, tokenOwner,
        nftName, nftSymbol, minted,
        priceRaw, priceTokens, rate, available, totalMeta, inventory, usdcAddr, ownsNft, saleOwner,
      ] = await Promise.all([
        token.name(), token.symbol(), token.decimals(), token.totalSupply(), token.owner(),
        nft.name(), nft.symbol(), nft.totalMinted(),
        sale.nftPrice(), sale.nftPriceTokens(), sale.khcPerUsdc(),
        sale.availableMetadata(), sale.totalMetadata(), sale.khcInventory(), sale.usdc(), sale.ownsNFTContract(),
        sale.owner(),
      ])

      let balances = null
      if (account) {
        const usdc = readContract(readProvider, usdcAddr, ERC20_ABI)
        const [tokenBal, usdcBal, usdcDec, allowanceSale, usdcAllowanceSale, nftBal] = await Promise.all([
          token.balanceOf(account),
          usdc.balanceOf(account),
          usdc.decimals(),
          token.allowance(account, p.tokenToNFT),
          usdc.allowance(account, p.tokenToNFT),
          nft.balanceOf(account),
        ])
        balances = {
          tokenBal,
          usdcBal,
          usdcDec: Number(usdcDec),
          allowanceSale,
          usdcAllowanceSale,
          nftBal: Number(nftBal),
        }
      }

      setState({
        loading: false,
        error: null,
        data: {
          id,
          // ethers v6 Result spreads poorly — copy the named address fields explicitly.
          creator: p.creator,
          token: p.token,
          nft: p.nft,
          tokenToNFT: p.tokenToNFT,
          tokenName, tokenSymbol, tokenDecimals: Number(tokenDecimals), totalSupply, tokenOwner,
          nftName, nftSymbol, minted: Number(minted),
          priceRaw, priceTokens, rate,
          available: Number(available), totalMeta: Number(totalMeta), inventory, usdcAddr, ownsNft,
          saleOwner,
          // Admin controls show ONLY when the connected wallet IS the sale contract's
          // actual on-chain owner() — not just the registry creator (requirement #2).
          isAdmin: !!account && account.toLowerCase() === saleOwner.toLowerCase(),
          balances,
        },
      })
    } catch (e) {
      setState({ loading: false, error: e?.shortMessage || e?.message || 'Failed to read project', data: null })
    }
  }, [readProvider, id, account])

  useEffect(() => {
    load()
  }, [load])

  return { ...state, reload: load }
}

// Project ids whose on-chain owner() == connected account (i.e. you can admin them).
// Uses the live sale.owner() so transferred ownership is reflected (not just registry creator).
export function useOwnedProjectIds() {
  const { readProvider, account } = useWallet()
  const [state, setState] = useState({ loading: true, ids: [], error: null })

  const load = useCallback(async () => {
    if (!IS_CONFIGURED || !readProvider || !account) {
      return setState({ loading: false, ids: [], error: null })
    }
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const factory = readContract(readProvider, FACTORY_ADDRESS, FACTORY_ABI)
      const count = Number(await factory.projectCount())
      const raw = await Promise.all(Array.from({ length: count }, (_, i) => factory.getProject(i)))
      const owners = await Promise.all(
        raw.map((p) => readContract(readProvider, p.tokenToNFT, TOKEN_TO_NFT_ABI).owner()),
      )
      const ids = []
      owners.forEach((o, i) => {
        if (o.toLowerCase() === account.toLowerCase()) ids.push(i)
      })
      setState({ loading: false, ids, error: null })
    } catch (e) {
      setState({ loading: false, ids: [], error: e?.shortMessage || e?.message || 'Failed to read' })
    }
  }, [readProvider, account])

  useEffect(() => {
    load()
  }, [load])

  return { ...state, reload: load }
}

// Helper: run a write tx with toast lifecycle. Returns the receipt or throws.
export async function runTx(getSigner, build, toast, labels) {
  const id = toast.push({ status: 'pending', title: labels.pending, message: 'Confirm in your wallet…' })
  try {
    const signer = await getSigner()
    const tx = await build(signer)
    toast.update(id, { status: 'pending', title: labels.pending, message: 'Waiting for confirmation…', hash: tx.hash })
    const receipt = await tx.wait()
    toast.update(id, { status: 'success', title: labels.success, message: '', hash: tx.hash })
    return receipt
  } catch (e) {
    // Tx rejected/failed: never leave the "Confirm in your wallet…" toast spinning.
    // Drop the pending toast; the caller shows the readable error toast.
    toast.dismiss(id)
    throw e // caller maps to a readable message + toast
  }
}
