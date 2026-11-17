import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Contract } from 'ethers'
import { ArrowRight, CircleCheck, TriangleAlert } from 'lucide-react'
import { Button, Field, Input, AddressChip } from '../components/ui'
import Schematic from '../components/Schematic'
import WalletButton from '../components/WalletButton'
import { useWallet } from '../lib/wallet'
import { useToast } from '../lib/toast'
import { runTx } from '../hooks/chain'
import { FACTORY_ABI } from '../config/abis'
import { FACTORY_ADDRESS, USDC_ADDRESS, IS_CONFIGURED } from '../config/contracts'
import { readableError } from '../lib/format'

const EMPTY = {
  tokenName: '',
  tokenSymbol: '',
  supply: '1000000',
  nftName: '',
  nftSymbol: '',
  price: '5',
  rate: '10',
}

function validate(f) {
  const e = {}
  if (!f.tokenName.trim()) e.tokenName = 'Required'
  if (!/^[A-Za-z0-9]{2,11}$/.test(f.tokenSymbol)) e.tokenSymbol = '2–11 letters/numbers'
  if (!(Number(f.supply) > 0)) e.supply = 'Must be greater than 0'
  if (!f.nftName.trim()) e.nftName = 'Required'
  if (!/^[A-Za-z0-9]{2,11}$/.test(f.nftSymbol)) e.nftSymbol = '2–11 letters/numbers'
  if (!(Number(f.price) > 0)) e.price = 'Must be greater than 0'
  if (!(Number(f.rate) > 0)) e.rate = 'Must be greater than 0'
  return e
}

export default function CreateProject() {
  const navigate = useNavigate()
  const { account, isTargetChain, networkName, getSigner } = useWallet()
  const toast = useToast()
  const [f, setF] = useState(EMPTY)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  const errors = useMemo(() => validate(f), [f])
  const valid = Object.keys(errors).length === 0
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setTouched(true)
    if (!valid || !account || !isTargetChain) return
    setSubmitting(true)
    try {
      const receipt = await runTx(
        getSigner,
        async (signer) => {
          const factory = new Contract(FACTORY_ADDRESS, FACTORY_ABI, signer)
          return factory.createProject({
            tokenName: f.tokenName.trim(),
            tokenSymbol: f.tokenSymbol.trim(),
            initialSupplyWholeTokens: BigInt(f.supply),
            nftName: f.nftName.trim(),
            nftSymbol: f.nftSymbol.trim(),
            nftPriceTokens: BigInt(f.price),
            khcPerUsdc: BigInt(f.rate),
            usdc: USDC_ADDRESS,
          })
        },
        toast,
        { pending: 'Deploying your project', success: 'Project deployed' },
      )
      // Decode ProjectCreated to get the id + addresses.
      const iface = new Contract(FACTORY_ADDRESS, FACTORY_ABI, null).interface
      let created = null
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log)
          if (parsed?.name === 'ProjectCreated') {
            created = {
              id: Number(parsed.args.projectId),
              token: parsed.args.token,
              nft: parsed.args.nft,
              tokenToNFT: parsed.args.tokenToNFT,
            }
            break
          }
        } catch {
          /* not our event */
        }
      }
      setResult(created)
    } catch (err) {
      toast.push({ status: 'error', title: 'Deployment failed', message: readableError(err) })
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    return (
      <Page>
        <div className="mx-auto max-w-xl">
          <div className="plate bg-ink-800 p-7 text-center">
            <span className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-xl border border-confirmed/30 bg-confirmed/10 text-confirmed">
              <CircleCheck className="h-6 w-6" strokeWidth={1.75} />
            </span>
            <h1 className="text-heading text-fg">Project deployed</h1>
            <p className="mt-2 text-[14px] text-fg-dim">
              Three contracts are live on-chain and owned by you.
            </p>
            <div className="mt-6 space-y-2.5 text-left">
              <AddrLine label="Token" a={result.token} />
              <AddrLine label="NFT" a={result.nft} />
              <AddrLine label="Sale" a={result.tokenToNFT} />
            </div>
            <div className="mt-6 flex items-start gap-2.5 rounded-[11px] border border-hair bg-ink p-3.5 text-left">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-molten" strokeWidth={2} />
              <p className="text-[12.5px] leading-relaxed text-fg-dim">
                Next, as admin: deposit token inventory and register NFT metadata on the project page.
                The factory can’t do this for you — you hold the supply.
              </p>
            </div>
            <Button className="mt-6 w-full" size="lg" onClick={() => navigate(`/project/${result.id}`)}>
              Open project <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
          </div>
        </div>
      </Page>
    )
  }

  return (
    <Page>
      <div className="grid gap-12 lg:grid-cols-[1fr_minmax(320px,0.8fr)]">
        {/* form */}
        <form onSubmit={submit} className="order-2 lg:order-1">
          <h1 className="text-title font-semibold text-fg">Create a project</h1>
          <p className="mt-2.5 max-w-measure text-[15px] text-fg-dim">
            Set the parameters. One transaction deploys all three contracts and wires ownership.
          </p>

          <Section title="Token" n="01">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Token name" htmlFor="tn" error={touched && errors.tokenName}>
                <Input id="tn" value={f.tokenName} onChange={set('tokenName')} placeholder="Khalid Token" maxLength={40} />
              </Field>
              <Field label="Symbol" htmlFor="ts" error={touched && errors.tokenSymbol}>
                <Input id="ts" value={f.tokenSymbol} onChange={set('tokenSymbol')} placeholder="KHC" mono />
              </Field>
            </div>
            <Field label="Initial supply" htmlFor="sp" suffix="whole tokens" hint="Minted to you at deploy." error={touched && errors.supply}>
              <Input id="sp" value={f.supply} onChange={set('supply')} inputMode="numeric" mono />
            </Field>
          </Section>

          <Section title="Collection & sale" n="02">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Collection name" htmlFor="nn" error={touched && errors.nftName}>
                <Input id="nn" value={f.nftName} onChange={set('nftName')} placeholder="Khalid NFT Collection" maxLength={40} />
              </Field>
              <Field label="Collection symbol" htmlFor="ns" error={touched && errors.nftSymbol}>
                <Input id="ns" value={f.nftSymbol} onChange={set('nftSymbol')} placeholder="KNFT" mono />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="NFT price" htmlFor="pr" suffix={`${f.tokenSymbol || 'tokens'} / NFT`} error={touched && errors.price}>
                <Input id="pr" value={f.price} onChange={set('price')} inputMode="numeric" mono />
              </Field>
              <Field label="USDC rate" htmlFor="rt" suffix={`${f.tokenSymbol || 'tokens'} / USDC`} error={touched && errors.rate}>
                <Input id="rt" value={f.rate} onChange={set('rate')} inputMode="numeric" mono />
              </Field>
            </div>
          </Section>

          <div className="mt-9">
            {!IS_CONFIGURED ? (
              <div className="plate flex items-start gap-3 bg-ink-800 p-5">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-molten" strokeWidth={2} />
                <p className="text-[13.5px] leading-relaxed text-fg-dim">
                  The form is live, but deploying is disabled until the factory address is set in this
                  build. Deploy the contracts (local Anvil or Sepolia), then add{' '}
                  <span className="font-mono text-fg">VITE_FACTORY_ADDRESS</span> to the frontend{' '}
                  <span className="font-mono text-fg">.env</span>.
                </p>
              </div>
            ) : !account || !isTargetChain ? (
              <div className="plate flex flex-col items-start gap-3 bg-ink-800 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13.5px] text-fg-dim">Connect your wallet on {networkName} to deploy.</p>
                <WalletButton size="md" />
              </div>
            ) : (
              <Button type="submit" size="lg" loading={submitting} disabled={touched && !valid}>
                Deploy project <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Button>
            )}
            {touched && !valid && account && (
              <p className="mt-3 text-[12.5px] text-danger">Fix the highlighted fields to continue.</p>
            )}
          </div>
        </form>

        {/* live preview */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start">
          <div className="plate bg-ink-800/60 p-5 shadow-plate">
            <div className="mb-4 flex items-center justify-between">
              <span className="label">Preview</span>
              <span className="label text-fg-faint">wiring</span>
            </div>
            <Schematic
              animate={false}
              tokenLabel={f.tokenSymbol ? f.tokenSymbol.toUpperCase() : 'TOKEN'}
              nftLabel={f.nftSymbol ? f.nftSymbol.toUpperCase() : 'NFT'}
              saleLabel="SALE"
              active={{
                token: !!f.tokenSymbol,
                sale: !!f.tokenSymbol,
                nft: !!f.nftSymbol,
              }}
            />
            <dl className="mt-4 space-y-2 border-t border-hair/60 pt-4">
              <PreviewRow k="Price">{f.price || '—'} {f.tokenSymbol || 'tokens'} / NFT</PreviewRow>
              <PreviewRow k="Rate">1 USDC = {f.rate || '—'} {f.tokenSymbol || 'tokens'}</PreviewRow>
              <PreviewRow k="Supply">{f.supply ? Number(f.supply).toLocaleString() : '—'}</PreviewRow>
            </dl>
          </div>
        </aside>
      </div>
    </Page>
  )
}

function Page({ children }) {
  return <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">{children}</div>
}

function Section({ title, n, children }) {
  return (
    <section className="mt-10 border-t border-hair/70 pt-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="font-mono text-[12px] text-molten">{n}</span>
        <h2 className="text-[16px] font-medium text-fg">{title}</h2>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

function PreviewRow({ k, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="label">{k}</dt>
      <dd className="nums font-mono text-[12.5px] text-fg">{children}</dd>
    </div>
  )
}

function AddrLine({ label, a }) {
  return (
    <div className="flex items-center justify-between rounded-[10px] border border-hair bg-ink px-3.5 py-2.5">
      <span className="label">{label}</span>
      <AddressChip address={a} />
    </div>
  )
}
