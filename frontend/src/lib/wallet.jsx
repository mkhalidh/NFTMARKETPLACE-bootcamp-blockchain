import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserProvider, JsonRpcProvider } from 'ethers'
import {
  TARGET_CHAIN_ID,
  TARGET_CHAIN_HEX,
  TARGET_CHAIN_NAME,
  TARGET_CHAIN_PARAMS,
  PUBLIC_RPC_URL,
} from '../config/contracts'

const WalletCtx = createContext(null)
export const useWallet = () => useContext(WalletCtx)

const eth = () => (typeof window !== 'undefined' ? window.ethereum : undefined)

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null)
  const [chainId, setChainId] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const providerRef = useRef(null)

  const hasWallet = !!eth()
  const isTargetChain = chainId === TARGET_CHAIN_ID

  // Read-only provider for public data before (or without) a wallet connection.
  const readProvider = useMemo(() => {
    if (eth()) return new BrowserProvider(eth())
    if (PUBLIC_RPC_URL) return new JsonRpcProvider(PUBLIC_RPC_URL, TARGET_CHAIN_ID)
    return null
  }, [])

  const refresh = useCallback(async () => {
    const e = eth()
    if (!e) return
    const bp = new BrowserProvider(e)
    providerRef.current = bp
    const net = await bp.getNetwork().catch(() => null)
    if (net) setChainId(Number(net.chainId))
    const accts = await e.request({ method: 'eth_accounts' }).catch(() => [])
    setAccount(accts?.[0] ? accts[0] : null)
  }, [])

  useEffect(() => {
    refresh()
    const e = eth()
    if (!e?.on) return
    const onAccounts = (a) => setAccount(a?.[0] || null)
    const onChain = (hex) => setChainId(parseInt(hex, 16))
    e.on('accountsChanged', onAccounts)
    e.on('chainChanged', onChain)
    return () => {
      e.removeListener?.('accountsChanged', onAccounts)
      e.removeListener?.('chainChanged', onChain)
    }
  }, [refresh])

  const connect = useCallback(async () => {
    const e = eth()
    if (!e) {
      window.open('https://metamask.io/download/', '_blank', 'noopener')
      return
    }
    setConnecting(true)
    try {
      const accts = await e.request({ method: 'eth_requestAccounts' })
      setAccount(accts?.[0] || null)
      await refresh()
    } finally {
      setConnecting(false)
    }
  }, [refresh])

  const switchChain = useCallback(async () => {
    const e = eth()
    if (!e) return
    try {
      await e.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: TARGET_CHAIN_HEX }] })
    } catch (err) {
      // 4902 = chain not added yet.
      if (err?.code === 4902) {
        await e.request({ method: 'wallet_addEthereumChain', params: [TARGET_CHAIN_PARAMS] })
      } else {
        throw err
      }
    }
    await refresh()
  }, [refresh])

  const getSigner = useCallback(async () => {
    const e = eth()
    if (!e) throw new Error('No wallet found')
    const bp = new BrowserProvider(e)
    return bp.getSigner()
  }, [])

  const value = useMemo(
    () => ({
      account,
      chainId,
      connecting,
      hasWallet,
      isTargetChain,
      networkName: TARGET_CHAIN_NAME,
      readProvider,
      connect,
      switchChain,
      getSigner,
    }),
    [account, chainId, connecting, hasWallet, isTargetChain, readProvider, connect, switchChain, getSigner],
  )

  return <WalletCtx.Provider value={value}>{children}</WalletCtx.Provider>
}
