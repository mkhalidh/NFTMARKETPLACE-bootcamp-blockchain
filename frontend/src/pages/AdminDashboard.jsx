import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowUpRight, Inbox } from 'lucide-react'
import { useWallet } from '../lib/wallet'
import { useToast } from '../lib/toast'
import { useOwnedProjectIds, useProject, runTx } from '../hooks/chain'
import { Button, AddressChip, Spinner, Skeleton } from '../components/ui'
import AdminPanel from '../components/AdminPanel'
import { ConnectGate, NotConfigured, ErrorState } from '../components/states'
import { formatAmount, readableError } from '../lib/format'
import { IS_CONFIGURED } from '../config/contracts'

export default function AdminDashboard() {
  const { account, isTargetChain } = useWallet()
  const { loading, ids, error, reload } = useOwnedProjectIds()

  if (!IS_CONFIGURED) return <Wrap><NotConfigured /></Wrap>
  if (!account || !isTargetChain) {
    return (
      <Wrap>
        <ConnectGate title="Admin dashboard">
          Connect the wallet that owns a project to manage its inventory, metadata, rate and treasury.
        </ConnectGate>
      </Wrap>
    )
  }

  return (
    <Wrap>
      <div className="flex items-center gap-3 border-b border-hair/70 pb-7">
        <ShieldCheck className="h-6 w-6 text-molten" strokeWidth={1.9} />
        <div>
          <h1 className="text-title font-semibold text-fg">Admin dashboard</h1>
          <p className="mt-1.5 text-[14px] text-fg-dim">Projects your connected wallet owns.</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : ids.length === 0 ? (
        <div className="mx-auto flex max-w-md flex-col items-center px-5 py-20 text-center">
          <span className="mb-5 grid h-12 w-12 place-items-center rounded-xl border border-hair bg-ink-700 text-fg-dim">
            <Inbox className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <h2 className="text-heading text-fg">You don’t own any projects</h2>
          <p className="mt-2.5 max-w-measure text-[14px] leading-relaxed text-fg-dim">
            Create a project — your wallet becomes its admin and it shows up here to manage.
          </p>
          <Button as={Link} to="/create" className="mt-6">Create a project</Button>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {ids.map((id) => (
            <AdminProjectCard key={id} id={String(id)} />
          ))}
        </div>
      )}
    </Wrap>
  )
}

function AdminProjectCard({ id }) {
  const { getSigner } = useWallet()
  const toast = useToast()
  const { loading, error, data, reload } = useProject(id)

  const doTx = async (build, labels) => {
    try {
      await runTx(getSigner, build, toast, labels)
      await reload()
    } catch (err) {
      toast.push({ status: 'error', title: labels.fail || 'Transaction failed', message: readableError(err) })
    }
  }

  if (loading)
    return (
      <div className="plate flex items-center justify-center bg-ink-800 p-10">
        <Spinner className="h-5 w-5" />
      </div>
    )
  if (error || !data) return <div className="plate bg-ink-800 p-6 text-[14px] text-danger">{error || 'Failed to load'}</div>

  return (
    <div className="rounded-plate border border-molten/25 bg-ink-800 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hair/60 pb-5">
        <div>
          <h2 className="text-heading text-fg">{data.nftName}</h2>
          <p className="mt-1 text-[13px] text-fg-dim">{data.tokenName} · {data.tokenSymbol}</p>
          <Link to={`/project/${id}`} className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-fg-dim transition-colors hover:text-molten">
            View buyer page <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <AddressChip label="Sale" address={data.tokenToNFT} />
          <AddressChip label="Token" address={data.token} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-4">
        <Stat k="Inventory">{formatAmount(data.inventory, data.tokenDecimals, 0)} {data.tokenSymbol}</Stat>
        <Stat k="Minted">{data.minted}</Stat>
        <Stat k="Available NFTs">{data.available}</Stat>
        <Stat k="Rate">1 USDC = {data.rate.toString()} {data.tokenSymbol}</Stat>
      </div>

      <AdminPanel data={data} doTx={doTx} />
    </div>
  )
}

function Stat({ k, children }) {
  return (
    <div>
      <p className="label">{k}</p>
      <p className="mt-1.5 nums font-mono text-[14px] text-fg">{children}</p>
    </div>
  )
}

function Wrap({ children }) {
  return <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">{children}</div>
}
