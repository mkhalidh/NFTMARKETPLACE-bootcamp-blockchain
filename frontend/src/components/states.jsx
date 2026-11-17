import { Link } from 'react-router-dom'
import { Wallet, Unplug, Inbox, TriangleAlert, Settings2 } from 'lucide-react'
import { Button } from './ui'
import WalletButton from './WalletButton'
import { useWallet } from '../lib/wallet'
import { TARGET_CHAIN_NAME } from '../config/contracts'

function Shell({ icon: Icon, title, children, action }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-20 text-center">
      <span className="mb-5 grid h-12 w-12 place-items-center rounded-xl border border-hair bg-ink-700 text-fg-dim">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <h2 className="text-heading text-fg">{title}</h2>
      {children && <p className="mt-2.5 max-w-measure text-[14px] leading-relaxed text-fg-dim">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function EmptyProjects() {
  return (
    <Shell
      icon={Inbox}
      title="No projects deployed yet"
      action={
        <Button as={Link} to="/create">
          Create the first project
        </Button>
      }
    >
      The factory registry is empty. Once someone launches a project, it appears here — read live from the chain.
    </Shell>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <Shell
      icon={TriangleAlert}
      title="Couldn't read the chain"
      action={onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    >
      {message || 'The request to the chain failed. Check your connection and retry.'}
    </Shell>
  )
}

export function NotConfigured() {
  return (
    <Shell icon={Settings2} title="Factory address not set">
      This build has no <span className="font-mono text-fg">VITE_FACTORY_ADDRESS</span> yet. Deploy the contracts
      (local Anvil or Sepolia), then add the factory address from the deployment output to the frontend's{' '}
      <span className="font-mono text-fg">.env</span>.
    </Shell>
  )
}

export function ConnectGate({ title = 'Connect your wallet', children }) {
  const { account, isTargetChain, networkName } = useWallet()
  if (account && isTargetChain) return null
  return (
    <Shell
      icon={account ? Unplug : Wallet}
      title={account && !isTargetChain ? 'Wrong network' : title}
      action={<WalletButton size="md" />}
    >
      {account && !isTargetChain
        ? `This app runs on ${networkName}. Switch networks to continue.`
        : children || `Connect MetaMask on ${networkName} to read balances and transact.`}
    </Shell>
  )
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-hair/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="font-mono text-[11px] tracking-[0.1em] text-fg-faint">
          NFT·FOUNDRY — {TARGET_CHAIN_NAME.toUpperCase()} · NO REAL VALUE
        </p>
        <p className="text-[12px] text-fg-faint">
          Contracts: ERC-20 · ERC-721 · TokenToNFT · NFTFactory
        </p>
      </div>
    </footer>
  )
}
