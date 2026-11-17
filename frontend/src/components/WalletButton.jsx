import { useWallet } from '../lib/wallet'
import { Button } from './ui'
import { shortAddress } from '../lib/format'
import { Wallet, AlertTriangle } from 'lucide-react'

export default function WalletButton({ size = 'sm' }) {
  const { account, hasWallet, isTargetChain, networkName, connecting, connect, switchChain } = useWallet()

  if (!account) {
    return (
      <Button size={size} onClick={connect} loading={connecting}>
        <Wallet className="h-4 w-4" strokeWidth={2} />
        {hasWallet ? 'Connect wallet' : 'Install MetaMask'}
      </Button>
    )
  }

  if (!isTargetChain) {
    return (
      <Button size={size} variant="danger" onClick={switchChain}>
        <AlertTriangle className="h-4 w-4" strokeWidth={2} />
        Switch to {networkName}
      </Button>
    )
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-[11px] border border-hair bg-ink-700 py-1.5 pl-2.5 pr-3">
      <span className="live-dot" />
      <span className="font-mono text-[12px] text-fg nums">{shortAddress(account)}</span>
    </span>
  )
}
