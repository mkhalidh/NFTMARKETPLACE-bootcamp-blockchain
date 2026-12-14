import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Contract, parseUnits, MaxUint256 } from 'ethers'
import { ArrowLeft, Coins, Gem, ShieldCheck, Images } from 'lucide-react'
import { useProject, runTx } from '../hooks/chain'
import { useWallet } from '../lib/wallet'
import { useToast } from '../lib/toast'
import { Button, Input, Field, AddressChip, Spinner, Skeleton } from '../components/ui'
import Schematic from '../components/Schematic'
import { ErrorState, NotConfigured } from '../components/states'
import WalletButton from '../components/WalletButton'
import { ERC20_ABI, NFT_ABI, TOKEN_TO_NFT_ABI } from '../config/abis'
import { ipfsToHttp } from '../config/contracts'
import { formatAmount, readableError } from '../lib/format'

export default function ProjectDetail() {
  const { id } = useParams()
  const { loading, error, data, notConfigured, reload } = useProject(id)
  const { account, isTargetChain, networkName, getSigner } = useWallet()
  const toast = useToast()

  const doTx = async (build, labels) => {
    try {
      await runTx(getSigner, build, toast, labels)
      await reload()
    } catch (err) {
      toast.push({ status: 'error', title: labels.fail || 'Transaction failed', message: readableError(err) })
    }
  }

  if (notConfigured) return <Wrap><NotConfigured /></Wrap>
  if (loading) return <Wrap><div className="flex justify-center py-28"><Spinner className="h-5 w-5" /></div></Wrap>
  if (error || !data) return <Wrap><ErrorState message={error} onRetry={reload} /></Wrap>

  const canAct = account && isTargetChain
  const soldOut = data.available === 0

  return (
    <Wrap>
      <Link to="/explore" className="inline-flex items-center gap-1.5 text-[13px] text-fg-dim transition-colors hover:text-fg">
        <ArrowLeft className="h-4 w-4" strokeWidth={2} /> All projects
      </Link>

      {/* header */}
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="label mb-3">{data.tokenName} · {data.tokenSymbol}</p>
          <h1 className="text-title font-semibold text-fg">{data.nftName}</h1>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
            <AddressChip label="Token" address={data.token} />
            <AddressChip label="NFT" address={data.nft} />
            <AddressChip label="Sale" address={data.tokenToNFT} />
          </div>
        </div>
        <div className="plate bg-ink-800/60 p-5">
          <Schematic animate={false} tokenLabel={data.tokenSymbol} nftLabel={data.nftSymbol} saleLabel="SALE" />
        </div>
      </div>

      {/* spec */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="NFT price" accent>{data.priceTokens.toString()} {data.tokenSymbol}</Stat>
        <Stat label="USDC rate">1 USDC = {data.rate.toString()} {data.tokenSymbol}</Stat>
        <Stat label="Minted">{data.minted} · {data.available} left</Stat>
        <Stat label="Token inventory">{formatAmount(data.inventory, data.tokenDecimals, 0)} {data.tokenSymbol}</Stat>
      </div>

      {!data.ownsNft && (
        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-molten">
          <ShieldCheck className="h-4 w-4" strokeWidth={2} />
          NFT ownership not yet transferred to the sale contract — minting is paused until it is.
        </p>
      )}

      {/* actions */}
      {!canAct ? (
        <div className="plate mt-8 flex flex-col items-start gap-3 bg-ink-800 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-fg">Connect to buy</h2>
            <p className="mt-1 text-[13.5px] text-fg-dim">Connect MetaMask on {networkName} to buy {data.tokenSymbol} and mint NFTs.</p>
          </div>
          <WalletButton size="md" />
        </div>
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <BuyTokens data={data} doTx={doTx} />
          <BuyNFT data={data} doTx={doTx} soldOut={soldOut} />
        </div>
      )}

      {canAct && data.isAdmin && (
        <div className="mt-8 flex flex-col items-start gap-3 rounded-plate border border-molten/30 bg-molten/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-[18px] w-[18px] shrink-0 text-molten" strokeWidth={1.9} />
            <p className="text-[13.5px] leading-relaxed text-fg-dim">
              You’re the admin of this project. Manage inventory, metadata, rate and treasury in the admin dashboard.
            </p>
          </div>
          <Button as={Link} to="/admin" variant="secondary" size="sm">Open admin dashboard</Button>
        </div>
      )}

      {canAct && <MyNFTs data={data} />}
    </Wrap>
  )
}

/* ------------------------------------------------------------- Buy tokens */
function BuyTokens({ data, doTx }) {
  const [amount, setAmount] = useState('1')
  const b = data.balances
  const usdcRaw = useMemo(() => {
    try {
      return amount && Number(amount) > 0 ? parseUnits(amount, b?.usdcDec ?? 6) : 0n
    } catch {
      return 0n
    }
  }, [amount, b])
  const tokensOut = useMemo(() => (usdcRaw > 0n ? usdcRaw * data.rate * 10n ** BigInt(data.tokenDecimals) / 10n ** BigInt(b?.usdcDec ?? 6) : 0n), [usdcRaw, data, b])
  const needsApprove = b && b.usdcAllowanceSale < usdcRaw
  const insufficient = b && b.usdcBal < usdcRaw

  return (
    <Panel icon={Coins} title={`Buy ${data.tokenSymbol}`} sub={`Your balance: ${formatAmount(b?.usdcBal, b?.usdcDec ?? 6, 2)} USDC`}>
      <Field label="Pay with USDC" suffix="USDC">
        <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" mono />
      </Field>
      <div className="flex items-center justify-between rounded-[11px] border border-hair bg-ink px-3.5 py-3">
        <span className="label">You receive</span>
        <span className="nums font-mono text-[15px] text-molten">
          {formatAmount(tokensOut, data.tokenDecimals, 4)} {data.tokenSymbol}
        </span>
      </div>
      {insufficient && <p className="text-[12px] text-danger">Not enough USDC in your wallet.</p>}
      {needsApprove ? (
        <Button
          className="w-full"
          variant="secondary"
          disabled={usdcRaw <= 0n}
          onClick={() =>
            doTx(
              async (s) => new Contract(data.usdcAddr, ERC20_ABI, s).approve(data.tokenToNFT, MaxUint256),
              { pending: 'Approving USDC', success: 'USDC approved', fail: 'Approval failed' },
            )
          }
        >
          Approve USDC
        </Button>
      ) : (
        <Button
          className="w-full"
          disabled={usdcRaw <= 0n || insufficient}
          onClick={() =>
            doTx(
              async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).buyTokensWithUSDC(usdcRaw),
              { pending: `Buying ${data.tokenSymbol}`, success: `${data.tokenSymbol} received`, fail: 'Purchase failed' },
            )
          }
        >
          Buy {data.tokenSymbol}
        </Button>
      )}
    </Panel>
  )
}

/* --------------------------------------------------------------- Buy NFT */
function BuyNFT({ data, doTx, soldOut }) {
  const b = data.balances
  const needsApprove = b && b.allowanceSale < data.priceRaw
  const insufficient = b && b.tokenBal < data.priceRaw
  const blocked = soldOut || !data.ownsNft

  return (
    <Panel icon={Gem} title="Mint an NFT" sub={`Your balance: ${formatAmount(b?.tokenBal, data.tokenDecimals, 2)} ${data.tokenSymbol}`}>
      <div className="flex items-center justify-between rounded-[11px] border border-hair bg-ink px-3.5 py-3">
        <span className="label">Price</span>
        <span className="nums font-mono text-[15px] text-fg">{data.priceTokens.toString()} {data.tokenSymbol}</span>
      </div>
      {soldOut && <p className="text-[12.5px] text-fg-dim">All NFTs in this collection have been minted.</p>}
      {insufficient && !soldOut && <p className="text-[12px] text-danger">You need {data.priceTokens.toString()} {data.tokenSymbol}. Buy some first.</p>}
      {needsApprove && !blocked && !insufficient ? (
        <Button
          className="w-full"
          variant="secondary"
          onClick={() =>
            doTx(
              async (s) => new Contract(data.token, ERC20_ABI, s).approve(data.tokenToNFT, data.priceRaw),
              { pending: `Approving ${data.tokenSymbol}`, success: 'Approved', fail: 'Approval failed' },
            )
          }
        >
          Approve {data.priceTokens.toString()} {data.tokenSymbol}
        </Button>
      ) : (
        <Button
          className="w-full"
          disabled={blocked || insufficient}
          onClick={() =>
            doTx(
              async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).buyNFT(),
              { pending: 'Minting your NFT', success: 'NFT minted', fail: 'Mint failed' },
            )
          }
        >
          {blocked ? 'Minting unavailable' : 'Mint NFT'}
        </Button>
      )}
    </Panel>
  )
}

/* --------------------------------------------------------------- My NFTs */
function MyNFTs({ data }) {
  const { readProvider, account } = useWallet()
  const [state, setState] = useState({ loading: true, items: [] })
  const n = data.balances?.nftBal ?? 0

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!account || !readProvider || n === 0) {
        setState({ loading: false, items: [] })
        return
      }
      setState({ loading: true, items: [] })
      try {
        const nft = new Contract(data.nft, NFT_ABI, readProvider)
        // ERC721URIStorage has no enumeration — scan minted ids, keep the ones we own.
        const total = data.minted || 0
        const owners = await Promise.all(
          Array.from({ length: total }, (_, i) => nft.ownerOf(i + 1).catch(() => null)),
        )
        const mine = []
        owners.forEach((o, i) => {
          if (o && o.toLowerCase() === account.toLowerCase()) mine.push(i + 1)
        })
        const items = await Promise.all(
          mine.map(async (id) => {
            let image = null
            let name = `${data.nftSymbol} #${id}`
            let isIpfs = false
            try {
              const uri = await nft.tokenURI(id)
              isIpfs = uri.startsWith('ipfs://')
              const meta = await (await fetch(ipfsToHttp(uri))).json()
              if (meta?.image) image = ipfsToHttp(meta.image)
              if (meta?.name) name = meta.name
            } catch {
              /* metadata unreachable — show placeholder */
            }
            return { id, image, name, isIpfs }
          }),
        )
        if (!cancelled) setState({ loading: false, items })
      } catch {
        if (!cancelled) setState({ loading: false, items: [] })
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [account, readProvider, data.nft, data.minted, data.nftSymbol, n])

  return (
    <section className="mt-10 border-t border-hair/70 pt-8">
      <div className="mb-5 flex items-center gap-2.5">
        <Images className="h-[18px] w-[18px] text-fg-dim" strokeWidth={1.75} />
        <h2 className="text-heading text-fg">My NFTs</h2>
        <span className="label">{n} owned</span>
      </div>
      {n === 0 ? (
        <p className="text-[14px] text-fg-dim">You don’t own any NFTs from this collection yet. Mint one above.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(state.loading ? Array.from({ length: n }, (_, i) => ({ id: `s${i}`, skeleton: true })) : state.items).map(
            (it) => (
              <div key={it.id} className="plate overflow-hidden bg-ink-800">
                <div className="aspect-square border-b border-hair bg-ink">
                  {it.skeleton ? (
                    <Skeleton className="h-full w-full rounded-none" />
                  ) : it.image ? (
                    <img src={it.image} alt={it.name} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <Gem className="h-7 w-7 text-fg-faint" strokeWidth={1.25} />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  {it.skeleton ? (
                    <Skeleton className="h-3 w-16" />
                  ) : (
                    <>
                      <p className="truncate font-mono text-[12px] text-fg">{it.name}</p>
                      <p className="mt-0.5 text-[11px] text-fg-faint">#{it.id} · {it.isIpfs ? 'on IPFS' : 'local'}</p>
                    </>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      )}
    </section>
  )
}

/* ----------------------------------------------------------- primitives */
function Wrap({ children }) {
  return <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">{children}</div>
}

function Stat({ label, children, accent }) {
  return (
    <div className="plate bg-ink-800 p-4">
      <p className="label">{label}</p>
      <p className={`mt-2 nums font-mono text-[15px] ${accent ? 'text-molten' : 'text-fg'}`}>{children}</p>
    </div>
  )
}

function Panel({ icon: Icon, title, sub, children }) {
  return (
    <div className="plate bg-ink-800 p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-hair bg-ink text-fg-dim">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </span>
        <div>
          <h2 className="text-[16px] font-medium text-fg">{title}</h2>
          {sub && <p className="mt-0.5 text-[12.5px] text-fg-dim nums">{sub}</p>}
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}
